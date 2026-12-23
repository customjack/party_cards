import type { RoomSettings } from "../../../../engines/state";
import type { ReactionId, ReactionLimit } from "./reactions";

export type WinCondition =
  | { type: "all-stages" }
  | { type: "round-count"; target: number }
  | { type: "score-target"; target: number };

export type JudgeStrategy = "rotate" | "random" | "previous-winner";
export type RevealStyle = "all-at-once" | "one-at-a-time";
export type StageSettings = {
  id: string;
  name: string;
  hands: number;
};
export type HandSettings = {
  handSize: number;
  allowJudgeToSubmit: boolean;
  allowBlankCards: boolean;
  packIds: string[];
  useAllPacks: boolean;
  keepHandFromPreviousStage: boolean;
  maxDiscardsPerTurn: number;
  maxDiscardsPerStage: number | "unlimited";
  winnerPoints: number;
  judgeStrategy: JudgeStrategy;
};
export type PhaseSettings = {
  answerTimeSeconds: number;
  judgeTimeSeconds: number;
  resultsTimeSeconds: number;
  revealStyle: RevealStyle;
  revealTimeSeconds: number;
  endAnsweringWhenAllPlayed: boolean;
  anonymousSubmissions: boolean;
};
export type ReactionSettings = {
  allowReactionsAfterReveal: boolean;
  maxReactionsPerPlayer: ReactionLimit;
  maxReactionsPerTarget: ReactionLimit;
  reactionPoints: Record<ReactionId, number>;
};
export type RoundSettings = StageSettings &
  HandSettings &
  PhaseSettings &
  ReactionSettings;
export type GameSettings = RoomSettings & {
  schemaVersion: 1;
  allowSpectatorReactions: boolean;
  winCondition: WinCondition;
  scoreboardTimeSeconds: number;
  showScoreboardAfterEachHand: boolean;
  rounds: RoundSettings[];
};
