import type { CardState, WhiteCard } from "./cards";
import type { ReactionState } from "./reactions";
import type { ScoreState } from "./scores";

export type StageState = {
  cycleIndex: number;
  roundIndex: number;
  handIndex: number;
  totalHandIndex: number;
  discardsThisStage: Record<string, number>;
};

export type TurnState = {
  judgeId: string;
  submissions: Record<string, WhiteCard[]>;
  lockedPlayerIds: string[];
  discardsThisTurn: Record<string, number>;
  revealOrder: string[];
  winnerId?: string;
};

export type GameRuntime = StageState &
  TurnState &
  CardState &
  ReactionState &
  ScoreState;
