import type { GameRuntime } from "../../../types";
import { TargetRule } from "./TargetRule";

export class RoundCountRule extends TargetRule {
  protected readonly unit = "rounds";
  get description() {
    return `Highest score after ${this.target} hands`;
  }

  isComplete(game: GameRuntime) {
    return game.totalHandIndex + 1 >= this.target;
  }
}
