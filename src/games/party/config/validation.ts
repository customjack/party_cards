import type {
  CardPack,
  GameSettings,
  RoundSettings,
} from "../../../engines/cards/party/types";
import type { ValidationIssue } from "../../GameConfig";
export class SettingsValidator {
  static validateRound(
    round: RoundSettings,
    players: number,
  ): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    for (const [label, limit] of [
      ["Discards per turn", round.maxDiscardsPerTurn],
      ["Discards per stage", round.maxDiscardsPerStage],
    ] as const) {
      if (label === "Discards per stage" && limit === "unlimited") continue;
      if (
        typeof limit !== "number" ||
        !Number.isSafeInteger(limit) ||
        limit < 0
      )
        issues.push({
          level: "error",
          message: `${label} must be a non-negative whole number.`,
        });
    }
    if (round.hands < 1)
      issues.push({
        level: "error",
        message: "A stage needs at least one hand.",
      });
    if (round.handSize < 2)
      issues.push({
        level: "error",
        message: "Hand size must be at least two.",
      });
    if (players < 3 && !round.allowJudgeToSubmit)
      issues.push({
        level: "warning",
        message: "Three or more players works best when the judge sits out.",
      });
    return issues;
  }
  static validateGame(
    settings: GameSettings,
    players: number,
    packs: CardPack[],
  ): ValidationIssue[] {
    const issues = settings.rounds.flatMap((round, index) =>
      this.validateRound(round, players).map((issue) => ({
        ...issue,
        message: `Stage ${index + 1}: ${issue.message}`,
      })),
    );
    if (!Number.isInteger(settings.maxSpectators) || settings.maxSpectators < 0)
      issues.push({
        level: "error",
        message: "Spectator limit must be a non-negative whole number.",
      });
    if (!settings.rounds.length)
      issues.push({ level: "error", message: "Add at least one stage." });
    if (
      settings.winCondition.type !== "all-stages" &&
      settings.winCondition.target < 1
    )
      issues.push({
        level: "error",
        message: "The win-condition target must be at least one.",
      });
    if (
      settings.winCondition.type === "score-target" &&
      !settings.rounds.some((round) => round.winnerPoints > 0) &&
      !settings.rounds.some((round) =>
        Object.values(round.reactionPoints).some((points) => points > 0),
      )
    )
      issues.push({
        level: "error",
        message: "A score-target game needs at least one way to earn points.",
      });
    if (!packs.length)
      issues.push({
        level: "error",
        message: "Select at least one card pack.",
      });
    if (packs.length && !packs.some((pack) => pack.blackCards.length))
      issues.push({
        level: "error",
        message: "The selected packs have no black cards.",
      });
    if (packs.length && !packs.some((pack) => pack.whiteCards.length))
      issues.push({
        level: "error",
        message: "The selected packs have no white cards.",
      });
    if (players > settings.maxPlayers)
      issues.push({
        level: "error",
        message: "The lobby exceeds the player limit.",
      });
    settings.rounds.forEach((round, index) => {
      const roundPacks = packs.filter(
        (pack) => round.useAllPacks || round.packIds.includes(pack.id),
      );
      if (!roundPacks.length)
        issues.push({
          level: "error",
          message: `Stage ${index + 1} (${round.name}) has no enabled pack pool. Enable a pack in both the room and this stage before starting.`,
        });
      else if (
        !roundPacks.some((pack) =>
          pack.whiteCards.some((card) => round.allowBlankCards || !card.blank),
        )
      )
        issues.push({
          level: "error",
          message: `Stage ${index + 1} has no usable response cards with blank cards disabled.`,
        });
    });
    return issues;
  }
}
