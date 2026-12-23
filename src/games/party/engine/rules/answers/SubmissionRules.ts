import type { Player } from "../../../../../shared/players";
import type { GameRuntime, RoundSettings } from "../../types";
import { Deck } from "../../../../../engines/cards/Deck";
import { Hand } from "../../../../../engines/cards/Hand";

export class SubmissionRules {
  canAnswer(game: GameRuntime, round: RoundSettings, player: Player) {
    return (
      !player.spectator &&
      (round.allowJudgeToSubmit || player.id !== game.judgeId)
    );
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
        (player) => player.connected && this.canAnswer(game, round, player),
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
    if (!Object.hasOwn(game.submissions, playerId)) return false;
    game.winnerId = playerId;
    game.scores[playerId] = (game.scores[playerId] ?? 0) + points;
    return true;
  }
}
