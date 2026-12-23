import type {
  GameRuntime,
  GameSettings,
  RoundSettings,
  WinCondition,
} from "./types";
import type { WinRule } from "./rules/win/WinRule";
import { AllStagesRule } from "./rules/win/AllStagesRule";
import { RoundCountRule } from "./rules/win/targets/RoundCountRule";
import { ScoreTargetRule } from "./rules/win/targets/ScoreTargetRule";

type TargetType = Extract<WinCondition, { target: number }>["type"];

export const winConditions = {
  "all-stages": {
    label: "Complete all stages",
    create: (rounds: RoundSettings[]) => new AllStagesRule(rounds),
  },
  "round-count": {
    label: "Rounds played",
    targetLabel: "Rounds to play",
    defaultTarget: (rounds: RoundSettings[]) =>
      Math.max(
        1,
        rounds.reduce((sum, round) => sum + round.hands, 0),
      ),
    create: (target: number) => new RoundCountRule(target),
  },
  "score-target": {
    label: "First to a score",
    targetLabel: "Points to win",
    defaultTarget: () => 10,
    create: (target: number) => new ScoreTargetRule(target),
  },
} as const;

export function isTargetType(type: unknown): type is TargetType {
  return (
    typeof type === "string" &&
    type !== "all-stages" &&
    Object.hasOwn(winConditions, type)
  );
}

export function selectWinCondition(
  type: string,
  rounds: RoundSettings[],
): WinCondition {
  return isTargetType(type)
    ? { type, target: winConditions[type].defaultTarget(rounds) }
    : { type: "all-stages" };
}

export function createWinRule(settings: GameSettings): WinRule {
  const condition = settings.winCondition;
  return condition.type !== "all-stages"
    ? winConditions[condition.type].create(condition.target)
    : winConditions[condition.type].create(settings.rounds);
}

export const isGameComplete = (settings: GameSettings, game: GameRuntime) =>
  createWinRule(settings).isComplete(game);

export const nextStageIndex = (settings: GameSettings, currentIndex: number) =>
  (currentIndex + 1) % settings.rounds.length;
