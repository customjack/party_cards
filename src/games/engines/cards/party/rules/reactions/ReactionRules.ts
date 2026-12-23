import type { Player } from "../../../../../../shared/players";
import {
  REACTIONS,
  type Reaction,
  type ReactionLimit,
  type LobbySnapshot,
  type GameRuntime,
  type RoundSettings,
} from "../../types";

export function canReactDuringPhase(
  phase: LobbySnapshot["phase"],
  settings: Pick<RoundSettings, "allowReactionsAfterReveal">,
) {
  return (
    phase === "reveal" ||
    phase === "judging" ||
    (settings.allowReactionsAfterReveal === true && phase === "results")
  );
}

export class ReactionRules {
  canReact(state: LobbySnapshot, player: Player, targetPlayerId: string) {
    const game = state.game;
    if (
      !game ||
      player.id === targetPlayerId ||
      (player.spectator && !state.settings.allowSpectatorReactions) ||
      !Object.hasOwn(game.submissions, targetPlayerId)
    )
      return false;
    const round = state.settings.rounds[game.roundIndex];
    const given = game.reactions[player.id] ?? [];
    return (
      canReactDuringPhase(state.phase, round) &&
      this.within(round.maxReactionsPerPlayer, given.length) &&
      this.within(
        round.maxReactionsPerTarget,
        given.filter((item) => item.targetPlayerId === targetPlayerId).length,
      )
    );
  }
  private within(limit: ReactionLimit, count: number) {
    return limit === "unlimited" || count < limit;
  }

  react(state: LobbySnapshot, player: Player, choice: Reaction) {
    const game = state.game;
    if (!game || !this.canReact(state, player, choice.targetPlayerId))
      return false;
    const { reaction, targetPlayerId } = choice;
    const points =
      state.settings.rounds[game.roundIndex].reactionPoints[reaction] ?? 0;
    (game.reactions[player.id] ??= []).push({ reaction, targetPlayerId });
    const totals = (game.reactionTotals[targetPlayerId] ??= {});
    totals[reaction] = (totals[reaction] ?? 0) + 1;
    game.scores[targetPlayerId] = (game.scores[targetPlayerId] ?? 0) + points;
    return true;
  }

  counts(game: GameRuntime) {
    const totals: GameRuntime["reactionTotals"] = {};
    for (const given of Object.values(game.reactions)) {
      for (const { reaction, targetPlayerId } of given) {
        const counts = (totals[targetPlayerId] ??= {});
        counts[reaction] = (counts[reaction] ?? 0) + 1;
      }
    }
    return (id: string) =>
      REACTIONS.map((item) => ({
        ...item,
        count: totals[id]?.[item.id] ?? 0,
      })).filter((item) => item.count);
  }

  removePlayer(game: GameRuntime, id: string) {
    delete game.reactions[id];
    delete game.reactionTotals[id];
    for (const [reactor, given] of Object.entries(game.reactions)) {
      game.reactions[reactor] = given.filter(
        (item) => item.targetPlayerId !== id,
      );
    }
  }
}
