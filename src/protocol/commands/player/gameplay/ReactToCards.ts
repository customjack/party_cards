import { PartyCardRules } from "../../../../engines/cards/party/PartyCardRules";
import { canReactDuringPhase } from "../../../../engines/cards/party/rules/reactionRules";
import { type Player } from "../../../../shared/players";
import {
  REACTIONS,
  type GameRuntime,
  type ReactionId,
} from "../../../../engines/cards/party/types";
import type { CommandContext } from "../../Command";
import { isRecord } from "../../validation";
import { GameplayCommand } from "./GameplayCommand";

type Reaction = { targetPlayerId: string; reaction: ReactionId };

export class ReactToCards extends GameplayCommand<Reaction> {
  readonly type = "REACT";

  protected validate(value: unknown): value is Reaction {
    return (
      isRecord(value) &&
      typeof value.targetPlayerId === "string" &&
      REACTIONS.some((item) => item.id === value.reaction)
    );
  }

  protected play(
    { room }: CommandContext,
    player: Player,
    game: GameRuntime,
    { targetPlayerId, reaction }: Reaction,
  ) {
    const round = room.flow.currentRound();
    if (
      !canReactDuringPhase(room.state.phase, round) ||
      (player.spectator && !room.state.settings.allowSpectatorReactions) ||
      !Object.hasOwn(game.submissions, targetPlayerId)
    )
      return false;
    return PartyCardRules.react(
      game,
      player.id,
      targetPlayerId,
      reaction,
      round.reactionPoints[reaction] ?? 0,
      round.maxReactionsPerPlayer,
      round.maxReactionsPerTarget,
    );
  }
}
