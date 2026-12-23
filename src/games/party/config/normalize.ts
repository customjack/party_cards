import { isTargetType } from "../../../engines/cards/party/rules/win/winCondition";
import { defaultGameTemplate } from "./defaults";
import {
  REACTIONS,
  type GameSettings,
  type ReactionId,
  type RoundSettings,
} from "../../../engines/cards/party/types";
import { text } from "../../../shared/text";

export const normalizeSettings = (
  value: Partial<GameSettings> & { engineId?: string } & Partial<
      Pick<
        RoundSettings,
        | "reactionPoints"
        | "maxReactionsPerPlayer"
        | "maxReactionsPerTarget"
        | "allowReactionsAfterReveal"
      >
    >,
): GameSettings => {
  if (value.id === defaultGameTemplate.id)
    return structuredClone(defaultGameTemplate);
  const fallback = defaultGameTemplate.rounds[0];
  const {
    reactionPoints,
    maxReactionsPerPlayer,
    maxReactionsPerTarget,
    allowReactionsAfterReveal,
    engineId: _legacyEngineId,
    ...current
  } = value;
  const limit = (
    value: RoundSettings["maxReactionsPerPlayer"] | undefined,
    fallback: RoundSettings["maxReactionsPerPlayer"],
  ) =>
    value == null
      ? fallback
      : value === "unlimited" || Number(value) <= 0
        ? "unlimited"
        : Math.max(1, Math.floor(Number(value)) || 1);
  return {
    ...structuredClone(defaultGameTemplate),
    ...current,
    gameId: defaultGameTemplate.gameId,
    schemaVersion: 1,
    id: text(value.id, 100) || crypto.randomUUID(),
    name: text(value.name, 60) || "Custom game",
    maxPlayers: Math.max(2, Number(value.maxPlayers) || 12),
    winCondition: isTargetType(value.winCondition?.type)
      ? {
          type: value.winCondition.type,
          target: Math.max(
            1,
            Math.floor(Number(value.winCondition.target) || 1),
          ),
        }
      : { type: "all-stages" },
    showScoreboardAfterEachHand:
      value.showScoreboardAfterEachHand ??
      defaultGameTemplate.showScoreboardAfterEachHand,
    maxSpectators: Number.isFinite(value.maxSpectators)
      ? Math.max(0, Math.floor(value.maxSpectators!))
      : 64,
    allowSpectatorReactions: value.allowSpectatorReactions ?? true,
    rounds: Array.isArray(value.rounds)
      ? value.rounds.map((round) => ({
          ...structuredClone(fallback),
          ...round,
          id: round.id || crypto.randomUUID(),
          allowBlankCards: round.allowBlankCards ?? true,
          keepHandFromPreviousStage: round.keepHandFromPreviousStage ?? true,
          useAllPacks: round.useAllPacks ?? !round.packIds?.length,
          allowReactionsAfterReveal:
            round.allowReactionsAfterReveal ??
            allowReactionsAfterReveal ??
            false,
          maxReactionsPerPlayer: limit(
            round.maxReactionsPerPlayer ?? maxReactionsPerPlayer,
            fallback.maxReactionsPerPlayer,
          ),
          maxReactionsPerTarget: limit(
            round.maxReactionsPerTarget ?? maxReactionsPerTarget,
            fallback.maxReactionsPerTarget,
          ),
          reactionPoints: Object.fromEntries(
            REACTIONS.map(({ id }) => [
              id,
              Number(
                round.reactionPoints?.[id as ReactionId] ??
                  reactionPoints?.[id as ReactionId],
              ) || 0,
            ]),
          ) as RoundSettings["reactionPoints"],
          maxDiscardsPerTurn:
            round.maxDiscardsPerTurn ?? fallback.maxDiscardsPerTurn,
          maxDiscardsPerStage:
            round.maxDiscardsPerStage ?? fallback.maxDiscardsPerStage,
        }))
      : [],
  };
};
