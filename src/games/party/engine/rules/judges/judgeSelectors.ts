import type { JudgeStrategy } from "../../types";
import type { JudgeSelector } from "./JudgeSelector";
import { Rotation } from "./strategies/Rotation";
import { PreviousWinner } from "./strategies/PreviousWinner";
import { RandomJudge } from "./strategies/RandomJudge";

export type JudgeSelectors = Readonly<Record<JudgeStrategy, JudgeSelector>>;
export const judgeSelectors: JudgeSelectors = {
  rotate: new Rotation(),
  random: new RandomJudge(),
  "previous-winner": new PreviousWinner(),
};
