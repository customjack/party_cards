import type { GameRuntime } from "../../../types";
import { TargetRule } from "./TargetRule";

export class ScoreTargetRule extends TargetRule {
  protected readonly unit = "points";
  get description() {
    return `First to ${this.summary}`;
  }

  isComplete(game: GameRuntime) {
    return Object.values(game.scores).some((score) => score >= this.target);
  }
}
