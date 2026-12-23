import { JudgeSelector, type JudgeContext } from "../JudgeSelector";

export class Rotation extends JudgeSelector {
  readonly label = "Rotate";
  protected choose(ids: readonly string[], turn: JudgeContext) {
    return this.rotate(ids, turn.judgeId);
  }
}
