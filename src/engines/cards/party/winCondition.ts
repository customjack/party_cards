import type { GameRuntime, GameSettings } from "./types";
import type { WinRule } from "./rules/win/WinRule";
import { AllStagesRule } from "./rules/win/AllStagesRule";
import { RoundCountRule } from "./rules/win/targets/RoundCountRule";
import { ScoreTargetRule } from "./rules/win/targets/ScoreTargetRule";

export function createWinRule(settings: GameSettings): WinRule {
  const condition = settings.winCondition;
  switch (condition.type) {
    case "all-stages":
      return new AllStagesRule(settings.rounds);
    case "round-count":
      return new RoundCountRule(condition.target);
    case "score-target":
      return new ScoreTargetRule(condition.target);
  }
}

export const isGameComplete = (settings: GameSettings, game: GameRuntime) =>
  createWinRule(settings).isComplete(game);

export const nextStageIndex = (settings: GameSettings, currentIndex: number) =>
  (currentIndex + 1) % settings.rounds.length;
