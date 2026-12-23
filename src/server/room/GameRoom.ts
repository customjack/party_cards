import type { GameEngine, EngineState } from "../../games/engines/GameEngine";
import { NAME_MAX_LENGTH, type ProfilePayload } from "../../shared/players";

export class GameRoom<S extends EngineState> {
  readonly state: S;
  readonly engine: GameEngine<S>;
  private readonly broadcast: () => void;
  private readonly fail: (reason: string) => void;

  constructor(
    engine: GameEngine<S>,
    broadcast: () => void,
    fail: (reason: string) => void,
  ) {
    this.engine = engine;
    this.state = engine.state;
    this.broadcast = broadcast;
    this.fail = fail;
  }

  // Return a rejection reason before binding the connection to this seat.
  admit(id: string, profile: ProfilePayload): string | undefined {
    const { players, settings, phase } = this.state;
    const existing = players.find((player) => player.id === id);
    if (existing) {
      existing.connected = true;
      return;
    }
    const occupied = players.filter(
      (p) => !p.spectator || p.waitingForNextHand,
    ).length;
    const openSeat = occupied < settings.maxPlayers;
    const active = phase !== "lobby";
    const waitingForNextHand =
      active && !profile.spectator && openSeat && settings.lateJoin;
    const spectator = profile.spectator || active || !openSeat;
    if (spectator) {
      if (players.filter((p) => p.spectator).length >= settings.maxSpectators)
        return `The spectator limit (${settings.maxSpectators}) has been reached.`;
      if (!waitingForNextHand && !settings.allowSpectators)
        return "This room is not accepting spectators.";
      if (
        !profile.spectator &&
        !waitingForNextHand &&
        settings.fullRoomFallback === "reject"
      )
        return "This game is not accepting another player right now.";
    }
    players.push({
      ...this.cleanProfile(profile),
      id,
      spectator,
      waitingForNextHand,
      connected: true,
      isHost: false,
    });
  }

  depart(id: string, voluntary: boolean) {
    if (voluntary && this.state.phase === "lobby") {
      this.state.players = this.state.players.filter(
        (player) => player.id !== id,
      );
    } else {
      const player = this.state.players.find((player) => player.id === id);
      if (player) player.connected = false;
    }
    this.broadcast();
  }

  updateSettings(settings: S["settings"], resourceIds: string[]) {
    if (this.state.phase !== "lobby") return;
    if (
      settings.maxPlayers <
        this.state.players.filter((p) => !p.spectator || p.waitingForNextHand)
          .length ||
      settings.maxSpectators <
        this.state.players.filter((p) => p.spectator).length
    ) {
      this.fail(
        "Seat limits cannot be lower than the number of occupied seats.",
      );
      return;
    }
    this.state.settings = structuredClone(settings);
    this.engine.selectResources(resourceIds);
    this.broadcast();
  }
  setPlayerSpectator(playerId: string, spectator: boolean) {
    const player = this.state.players.find((item) => item.id === playerId);
    if (!player?.connected || this.state.phase === "finished") return false;
    const error = this.engine.roleChangeError(playerId, spectator);
    if (error) {
      this.fail(error);
      return false;
    }
    if (!spectator && player.spectator && this.state.phase !== "lobby") {
      player.waitingForNextHand = true;
    } else {
      player.spectator = spectator;
      player.waitingForNextHand = false;
      this.engine.onPlayerRoleChanged(player);
    }
    this.broadcast();
    return true;
  }
  kickPlayer(playerId: string) {
    const player = this.state.players.find((item) => item.id === playerId);
    if (!player || player.isHost) return;
    this.state.players = this.state.players.filter(
      (item) => item.id !== playerId,
    );
    this.engine.onPlayerRemoved(playerId);
  }
  reassignPlayer(sourceId: string, targetId: string) {
    const source = this.state.players.find((player) => player.id === sourceId);
    const target = this.state.players.find((player) => player.id === targetId);
    if (
      !this.state.game ||
      !source?.connected ||
      source.isHost ||
      !target ||
      target.isHost ||
      target.spectator ||
      sourceId === targetId
    )
      return false;
    source.connected = false;
    source.waitingForNextHand = false;
    if (source.spectator)
      this.state.players = this.state.players.filter(
        (player) => player.id !== sourceId,
      );
    target.connected = true;
    target.waitingForNextHand = false;
    return true;
  }
  cleanProfile(profile: ProfilePayload): ProfilePayload {
    return {
      name:
        String(profile.name || "Player")
          .trim()
          .slice(0, NAME_MAX_LENGTH) || "Player",
      avatar: String(profile.avatar || "✦"),
      avatarColor: /^#[0-9a-f]{6}$/i.test(profile.avatarColor)
        ? profile.avatarColor
        : "#ffc83d",
      spectator: Boolean(profile.spectator),
    };
  }
}
