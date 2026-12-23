import type { GameRuntime, RoundSettings } from "../types";
export function remainingDiscards(
  game: GameRuntime,
  round: RoundSettings,
  playerId: string,
) {
  return Math.max(
    0,
    Math.min(
      round.maxDiscardsPerTurn - (game.discardsThisTurn[playerId] ?? 0),
      round.maxDiscardsPerStage === "unlimited"
        ? Infinity
        : round.maxDiscardsPerStage - (game.discardsThisStage[playerId] ?? 0),
    ),
  );
}
