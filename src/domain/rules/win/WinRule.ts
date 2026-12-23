import type { GameRuntime } from "../../types";

export abstract class WinRule {
  abstract readonly summary: string;
  abstract readonly description: string;
  abstract isComplete(game: GameRuntime): boolean;
}
