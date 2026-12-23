export type ScoreHistoryPoint = {
  turn: number;
  cycleIndex: number;
  roundIndex: number;
  roundStartTurn: number;
  scores: Record<string, number>;
  names: Record<string, string>;
};
export type ScoreState = {
  scoreHistory: ScoreHistoryPoint[];
  scores: Record<string, number>;
};
