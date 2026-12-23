import { JudgeSelector, type JudgeContext } from "../JudgeSelector";

export class RandomJudge extends JudgeSelector {
  readonly label = "Random";
  protected choose(ids: readonly string[], turn: JudgeContext) {
    const choices = ids.filter((id) => id !== turn.judgeId);
    return choices[Math.floor(Math.random() * choices.length)];
  }
}
