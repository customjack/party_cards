import { JudgeSelector, type JudgeContext } from "../JudgeSelector";

export class PreviousWinner extends JudgeSelector {
  readonly label = "Previous winner";
  protected choose(ids: readonly string[], turn: JudgeContext) {
    return turn.winnerId && ids.includes(turn.winnerId)
      ? turn.winnerId
      : this.rotate(ids, turn.judgeId);
  }
}
