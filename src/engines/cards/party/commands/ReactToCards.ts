import { canReactDuringPhase } from "../rules/reactionRules";
import { type Player } from "../../../../shared/players";
import { REACTIONS, type GameRuntime, type ReactionId } from "../types";
import type { PartyCardGameEngine } from "../PartyCardGameEngine";
import { isRecord } from "../../../../protocol/commands/validation";
import { PartyCommand } from "./PartyCommand";

type Reaction = { targetPlayerId: string; reaction: ReactionId };

export class ReactToCards extends PartyCommand<Reaction> {
  readonly type = "REACT";

  protected validate(value: unknown): value is Reaction {
    return (
      isRecord(value) &&
      typeof value.targetPlayerId === "string" &&
      REACTIONS.some((item) => item.id === value.reaction)
    );
  }

  protected apply(
    engine: PartyCardGameEngine,
    player: Player,
    game: GameRuntime,
    { targetPlayerId, reaction }: Reaction,
  ) {
    const round = engine.currentRound();
    if (
      !canReactDuringPhase(engine.state.phase, round) ||
      (player.spectator && !engine.state.settings.allowSpectatorReactions) ||
      !Object.hasOwn(game.submissions, targetPlayerId)
    )
      return false;
    return engine.rules.react(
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
