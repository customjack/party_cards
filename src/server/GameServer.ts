import type { ProfilePayload } from "../shared/players";
import type {
  CardPack,
  GameSettings,
  LobbySnapshot,
} from "../engines/cards/party/types";
import {
  createCommandRegistry,
  type CommandContext,
  type CommandMessage,
  type CommandRegistry,
} from "../protocol/commands";
import type { HostEvent } from "../protocol/events";
import { GameRoom } from "./room/GameRoom";
import { SeatRegistry } from "./room/SeatRegistry";

export interface ServerChannel {
  send(event: HostEvent): void;
  close(): void;
}

interface Seat {
  id: string;
  token: string;
}

export interface ServerOptions {
  code: string;
  host: ProfilePayload;
  settings: GameSettings;
  packs: CardPack[];
  commands?: CommandRegistry;
  onSnapshot?: (snapshot: LobbySnapshot) => void;
  onError?: (reason: string) => void;
}

export class GameServer {
  private readonly room: GameRoom;
  private readonly seats = new SeatRegistry();
  private readonly clients = new Map<ServerChannel, Seat | undefined>();
  private readonly commands: CommandRegistry;
  private readonly onSnapshot?: ServerOptions["onSnapshot"];
  private readonly onError?: ServerOptions["onError"];

  constructor(options: ServerOptions) {
    this.commands = options.commands ?? createCommandRegistry();
    this.onSnapshot = options.onSnapshot;
    this.onError = options.onError;
    this.room = new GameRoom(
      options.code,
      options.host,
      options.settings,
      options.packs,
      () => this.broadcast(),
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

  connect(channel: ServerChannel) {
    this.clients.set(channel, undefined);
    const remote = {
      send: (event: HostEvent) => channel.send(event),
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

  private join(channel: ServerChannel, profile: ProfilePayload, token: string) {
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

  private assign(channel: ServerChannel, id: string, token: string) {
    this.clients.set(channel, { id, token });
    this.seats.assign(token, id);
    channel.send({ type: "ASSIGNED_PLAYER", payload: { playerId: id } });
  }

  private disconnect(channel: ServerChannel, voluntary: boolean) {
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
    updateSettings: (settings: GameSettings, ids: string[]) =>
      this.room.updateSettings(settings, ids),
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

export type RoomAdmin = GameServer["admin"];
