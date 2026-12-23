import type { GameDefinition } from "../../src/games/GameDefinition";
import {
  GameplayCommand,
  type CommandContext,
} from "../../src/protocol/commands";
import { GameEngine } from "../../src/games/engines/GameEngine";
import type { RoomSettings, RoomState } from "../../src/games/engines/state";

type Puzzle = RoomState<
  RoomSettings & { moves: number },
  { remaining: number },
  "solving"
>;

const defaults: Puzzle["settings"] = {
  schemaVersion: 1,
  gameId: "puzzle",
  id: "test",
  name: "test",
  moves: 5,
  maxPlayers: 2,
  maxSpectators: 0,
  allowSpectators: false,
  lateJoin: false,
  takeoverDisconnectedPlayers: false,
  fullRoomFallback: "reject",
};
class ClocklessPuzzle extends GameEngine<Puzzle> {
  start() {
    this.state.game = { remaining: this.state.settings.moves };
    this.state.phase = "solving";
  }
  useMove() {
    if (!this.state.game || this.state.game.remaining === 0) return false;
    this.state.game.remaining--;
    return true;
  }
  advancePhase() {
    this.state.phase = "finished";
  }
  viewFor() {
    return structuredClone(this.state);
  }
}

class Move extends GameplayCommand {
  readonly type = "puzzle:move";
  protected validate(payload: unknown): payload is undefined {
    return payload === undefined;
  }
  protected play({ room }: CommandContext) {
    return room.engine instanceof ClocklessPuzzle && room.engine.useMove();
  }
}

const move = new Move();
const puzzle: GameDefinition<Puzzle, never> = {
  config: {
    id: "puzzle",
    defaults,
    storageKey: "puzzle-v1",
    create: () => structuredClone(defaults),
    normalize: (value) => ({ ...defaults, ...value }),
    validate: () => [],
  },
  commands: [move],
  createEngine: (state, _, broadcast) => new ClocklessPuzzle(state, broadcast),
};
export { type Puzzle, defaults, ClocklessPuzzle, move, puzzle };
