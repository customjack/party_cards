import { StageDealer } from "./dealing/StageDealer";
import { PartyDecks } from "./dealing/PartyDecks";
import { remainingDiscards } from "./discards";
import { Deck } from "../../Deck";
import { Hand } from "../../Hand";
import type { Player } from "../../../../shared/players";
import type {
  GameRuntime,
  ReactionId,
  ReactionLimit,
  RoundSettings,
} from "../types";

export class PartyCardRules {
  readonly stages: StageDealer;
  constructor(stages = new StageDealer()) {
    this.stages = stages;
  }
  submit(
    game: GameRuntime,
    playerId: string,
    cardIds: string[],
    blankAnswers: Record<string, string> = {},
  ) {
    const cards = new Hand(game.hands[playerId] ?? []).select(cardIds);
    if (!cards || cards.length !== game.blackCard.pick) return false;
    const resolved = cards.map((card) =>
      card.blank
        ? {
            ...card,
            text: String(blankAnswers[card.id] ?? "")
              .trim()
              .slice(0, 180),
          }
        : card,
    );
    if (resolved.some((card) => !card.text && !card.imageId)) return false;
    game.submissions[playerId] = resolved;
    if (!game.lockedPlayerIds.includes(playerId))
      game.lockedPlayerIds.push(playerId);
    return true;
  }

  discard(
    game: GameRuntime,
    round: RoundSettings,
    playerId: string,
    cardIds: string[],
  ) {
    const hand = new Hand(game.hands[playerId] ?? []);
    if (
      !Array.isArray(cardIds) ||
      !cardIds.length ||
      game.lockedPlayerIds.includes(playerId) ||
      cardIds.length > remainingDiscards(game, round, playerId) ||
      hand.size - cardIds.length < game.blackCard.pick ||
      !hand.discard(cardIds, new PartyDecks(game).responses)
    )
      return false;
    game.discardsThisTurn[playerId] =
      (game.discardsThisTurn[playerId] ?? 0) + cardIds.length;
    game.discardsThisStage[playerId] =
      (game.discardsThisStage[playerId] ?? 0) + cardIds.length;
    return true;
  }

  unlock(game: GameRuntime, playerId: string) {
    delete game.submissions[playerId];
    game.lockedPlayerIds = game.lockedPlayerIds.filter((id) => id !== playerId);
  }

  eligibleSubmitters(
    game: GameRuntime,
    round: RoundSettings,
    players: Player[],
  ) {
    return players
      .filter(
        (player) =>
          !player.spectator &&
          player.connected &&
          (round.allowJudgeToSubmit || player.id !== game.judgeId),
      )
      .map((player) => player.id);
  }

  autoSubmit(game: GameRuntime, round: RoundSettings, players: Player[]) {
    this.eligibleSubmitters(game, round, players).forEach((id) => {
      if (!game.lockedPlayerIds.includes(id)) {
        const preferred = [...(game.hands[id] ?? [])].sort(
          (left, right) => Number(left.blank) - Number(right.blank),
        );
        const selected = preferred.slice(0, game.blackCard.pick);
        this.submit(
          game,
          id,
          selected.map((card) => card.id),
          Object.fromEntries(
            selected
              .filter((card) => card.blank)
              .map((card) => [card.id, "No response."]),
          ),
        );
      }
    });
  }

  beginReveal(game: GameRuntime) {
    game.revealOrder = Deck.shuffled(Object.keys(game.submissions));
  }

  chooseWinner(game: GameRuntime, playerId: string, points: number) {
    if (!game.submissions[playerId]) return false;
    game.winnerId = playerId;
    game.scores[playerId] = (game.scores[playerId] ?? 0) + points;
    return true;
  }

  react(
    game: GameRuntime,
    reactorId: string,
    targetPlayerId: string,
    reaction: ReactionId,
    points = 0,
    totalLimit: ReactionLimit = "unlimited",
    targetLimit: ReactionLimit = 1,
  ) {
    const given = game.reactions[reactorId] ?? [];
    const within = (limit: ReactionLimit, count: number) =>
      limit === "unlimited" || count < limit;
    if (
      reactorId === targetPlayerId ||
      !within(totalLimit, given.length) ||
      !within(
        targetLimit,
        given.filter((item) => item.targetPlayerId === targetPlayerId).length,
      ) ||
      !game.submissions[targetPlayerId]
    )
      return false;
    game.reactions[reactorId] = [...given, { targetPlayerId, reaction }];
    const totals = (game.reactionTotals[targetPlayerId] ??= {});
    totals[reaction] = (totals[reaction] ?? 0) + 1;
    game.scores[targetPlayerId] = (game.scores[targetPlayerId] ?? 0) + points;
    return true;
  }
}
