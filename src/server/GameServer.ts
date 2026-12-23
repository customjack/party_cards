import type { ProfilePayload } from "../shared/players";
import type { EngineState } from "../engines/GameEngine";
import type { EngineDefinition } from "../engines/EngineRegistry";
import {
  createCommandRegistry,
  type CommandContext,
  type CommandMessage,
  type CommandRegistry,
} from "../protocol/commands";
import type { HostEvent } from "../protocol/events";
import { GameRoom } from "./room/GameRoom";
import { SeatRegistry } from "./room/SeatRegistry";

export interface ServerChannel<S> {
  send(event: HostEvent<S>): void;
  close(): void;
}

interface Seat {
  id: string;
  token: string;
}

export interface ServerOptions<S extends EngineState, R> {
  definition: EngineDefinition<S, R>;
  code: string;
  host: ProfilePayload;
  settings: S["settings"];
  resources: R[];
  commands?: CommandRegistry;
  onSnapshot?: (snapshot: S) => void;
  onError?: (reason: string) => void;
}

export class GameServer<S extends EngineState, R> {
  private readonly engineId: string;
  private readonly room: GameRoom<S>;
  private readonly seats = new SeatRegistry();
  private readonly clients = new Map<ServerChannel<S>, Seat | undefined>();
  private readonly commands: CommandRegistry;
  private readonly onSnapshot?: ServerOptions<S, R>["onSnapshot"];
  private readonly onError?: ServerOptions<S, R>["onError"];

  constructor(options: ServerOptions<S, R>) {
    const { definition, settings, host, code } = options;
    this.commands = (options.commands ?? createCommandRegistry()).withCommands(
      definition.commands,
    );
    this.engineId = definition.config.id;
    if (settings.engineId && settings.engineId !== this.engineId)
      throw new Error("Settings do not match the room engine.");
    this.onSnapshot = options.onSnapshot;
    this.onError = options.onError;
    const lobby = {
      roomCode: code,
      settings: { ...structuredClone(settings), engineId: this.engineId },
      phase: "lobby" as const,
      serverTime: Date.now(),
      players: [
        {
          ...host,
          id: "host",
          spectator:
            host.spectator &&
            settings.allowSpectators &&
            settings.maxSpectators > 0,
          connected: true,
          isHost: true,
        },
      ],
    };
    const broadcast = () => this.broadcast();
    this.room = new GameRoom(
      definition.create(lobby, options.resources, broadcast),
      broadcast,
      (reason) => this.onError?.(reason),
    );
  }

  get snapshot() {
    return this.room.engine.viewFor("host");
  }
  getImage(id: string) {
    return this.room.engine.imageFor("host", id);
  }
  tick() {
    this.room.engine.tick();
  }

  // Only the in-process host has access to this entry point.
  executeLocal(message: CommandMessage) {
    this.dispatch(message, "host");
  }

  destroy() {
    const channels = [...this.clients.keys()];
    this.clients.clear();
    for (const channel of channels) channel.close();
  }

  connect(channel: ServerChannel<S>) {
    this.clients.set(channel, undefined);
    const remote = {
      send: (event: HostEvent<S>) => channel.send(event),
      snapshot: () => {
        const seat = this.clients.get(channel);
        if (seat)
          channel.send({
            type: "SNAPSHOT",
            payload: this.room.engine.viewFor(seat.id),
          });
      },
      join: (profile: ProfilePayload, token: string) =>
        this.join(channel, profile, token),
      leave: () => this.disconnect(channel, true),
    };
    return {
      receive: (message: unknown) => {
        if (!this.clients.has(channel)) return;
        this.dispatch(message, this.clients.get(channel)?.id, remote);
      },
      disconnect: () => this.disconnect(channel, false),
    };
  }

  private dispatch(
    message: unknown,
    id?: string,
    remote?: CommandContext["remote"],
  ) {
    this.commands.dispatch(
      {
        room: this.room,
        player: this.room.state.players.find((player) => player.id === id),
        remote,
        broadcast: () => this.broadcast(),
        reject: (reason) => {
          if (remote) remote.send({ type: "REJECTED", payload: { reason } });
          else this.onError?.(reason);
        },
      },
      message,
    );
  }

  private join(
    channel: ServerChannel<S>,
    profile: ProfilePayload,
    token: string,
  ) {
    const current = this.clients.get(channel);
    if (current) {
      channel.send({
        type: "ASSIGNED_PLAYER",
        payload: { playerId: current.id },
      });
      this.broadcast();
      return;
    }
    const id = this.seats.resolve(token);
    const reason = this.room.admit(id, profile);
    if (reason) {
      channel.send({ type: "REJECTED", payload: { reason } });
      return;
    }
    this.evict(id, "Your seat was resumed in another connection.");
    this.assign(channel, id, token);
    this.broadcast();
  }

  private assign(channel: ServerChannel<S>, id: string, token: string) {
    this.clients.set(channel, { id, token });
    this.seats.assign(token, id);
    channel.send({ type: "ASSIGNED_PLAYER", payload: { playerId: id } });
  }

  private disconnect(channel: ServerChannel<S>, voluntary: boolean) {
    const seat = this.clients.get(channel);
    this.clients.delete(channel);
    if (seat) this.room.depart(seat.id, voluntary);
  }

  private evict(id: string, reason: string) {
    for (const [channel, seat] of this.clients) {
      if (seat?.id !== id) continue;
      // Retire the binding before close callbacks can mark the new owner offline.
      this.clients.delete(channel);
      channel.send({ type: "KICKED", payload: { reason } });
      channel.close();
    }
  }

  private kickPlayer(id: string) {
    if (id === "host") return;
    this.room.kickPlayer(id);
    this.seats.revoke(id);
    this.evict(id, "The host removed you from the game.");
    this.broadcast();
  }

  private reassignPlayer(sourceId: string, targetId: string) {
    for (const [channel, seat] of this.clients) {
      if (seat?.id !== sourceId) continue;
      if (!this.room.reassignPlayer(sourceId, targetId)) return false;
      this.seats.revoke(targetId);
      this.evict(targetId, "The host reassigned this seat.");
      this.assign(channel, targetId, seat.token);
      this.broadcast();
      return true;
    }
    return false;
  }

  // Administrative capabilities are deliberately absent from the wire protocol.
  readonly admin = {
    updateSettings: (settings: S["settings"], ids: string[] = []) => {
      if (settings.engineId && settings.engineId !== this.engineId) {
        this.onError?.("Cannot switch engines in an open room.");
        return;
      }
      this.room.updateSettings({ ...settings, engineId: this.engineId }, ids);
    },
    setPlayerSpectator: (id: string, spectator: boolean) =>
      this.room.setPlayerSpectator(id, spectator),
    setPlayerScore: (id: string, score: number) =>
      this.room.engine.setPlayerScore(id, score),
    kickPlayer: (id: string) => this.kickPlayer(id),
    reassignPlayer: (source: string, target: string) =>
      this.reassignPlayer(source, target),
    start: () => this.room.engine.start(),
    stopGame: () => this.room.engine.stopGame(),
    playAgain: () => this.room.engine.playAgain(),
    advancePhase: () => this.room.engine.advancePhase(),
    pauseTimer: () => this.room.engine.pauseTimer(),
    resumeTimer: () => this.room.engine.resumeTimer(),
    addTime: (seconds?: number) => this.room.engine.addTime(seconds),
  };

  broadcast() {
    this.onSnapshot?.(this.snapshot);
    for (const [channel, seat] of this.clients) {
      if (seat)
        channel.send({
          type: "SNAPSHOT",
          payload: this.room.engine.viewFor(seat.id),
        });
    }
  }
}

export type RoomAdmin<S extends EngineState> = GameServer<S, unknown>["admin"];
