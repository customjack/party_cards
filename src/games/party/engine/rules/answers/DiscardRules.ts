import { Hand } from "../../../../../engines/cards/Hand";
import { PartyDecks } from "../dealing/PartyDecks";
import type { GameRuntime, RoundSettings } from "../../types";
export class DiscardRules {
  remaining(game: GameRuntime, round: RoundSettings, playerId: string) {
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
      cardIds.length > this.remaining(game, round, playerId) ||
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
}
