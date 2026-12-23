import { roleChangeError } from "../../shared/seating";
import type { Player } from "../../shared/players";
import type { GameClock } from "./clock/GameClock";
import type { RoomSettings, RoomState } from "./state";

export type EngineState = RoomState<RoomSettings, unknown, string>;

export abstract class GameEngine<S extends EngineState> {
  readonly state: S;
  protected readonly broadcast: () => void;
  protected readonly clock?: GameClock;

  constructor(state: S, broadcast: () => void, clock?: GameClock) {
    this.state = state;
    this.broadcast = broadcast;
    this.clock = clock;
  }

  abstract start(): void;
  abstract advancePhase(reason?: "manual" | "timeout"): void;
  abstract viewFor(playerId: string): S;

  imageFor(_playerId: string, _imageId: string): string | undefined {
    return undefined;
  }
  setPlayerScore(_id: string, _score: number): boolean {
    return false;
  }
  roleChangeError(id: string, spectator: boolean): string | null {
    return roleChangeError(this.state, id, spectator);
  }
  selectResources(_ids: string[]) {}
  onPlayerRoleChanged(_player: Player) {}
  onPlayerRemoved(_id: string) {}

  playAgain() {
    if (this.state.phase === "finished") this.stopGame();
  }

  protected onStop() {}

  stopGame() {
    if (this.state.phase === "lobby") return;
    this.onStop();
    this.activateWaitingPlayers();
    this.state.game = undefined;
    this.state.phase = "lobby";
    this.clock?.clear();
    this.broadcast();
  }

  protected activateWaitingPlayers() {
    let seats = this.state.players.filter((player) => !player.spectator).length;
    for (const player of this.state.players) {
      if (player.waitingForNextHand && seats < this.state.settings.maxPlayers) {
        player.spectator = false;
        player.waitingForNextHand = false;
        seats++;
      }
    }
  }

  pauseTimer() {
    if (this.clock?.pause()) this.broadcast();
  }
  resumeTimer() {
    if (this.clock?.resume()) this.broadcast();
  }
  addTime(seconds = 30) {
    if (this.clock?.extend(seconds)) this.broadcast();
  }
  tick() {
    if (
      !this.clock ||
      this.state.phase === "lobby" ||
      this.state.phase === "finished"
    )
      return;
    if (this.clock.expired) this.advancePhase("timeout");
    else if (Date.now() % 5000 < 500) this.broadcast();
  }
}
