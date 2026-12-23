import { PartyCardRules } from "../../../../engines/cards/party/PartyCardRules";
import type { Player } from "../../../../shared/players";
import type { GameRuntime } from "../../../../engines/cards/party/types";
import type { CommandContext } from "../../Command";
import { isRecord, isStringList } from "../../validation";
import { GameplayCommand } from "./GameplayCommand";

type Submission = { cardIds: string[]; blankAnswers: Record<string, string> };

export class SubmitCards extends GameplayCommand<Submission> {
  readonly type = "SUBMIT_CARDS";

  protected validate(value: unknown): value is Submission {
    return (
      isRecord(value) &&
      isStringList(value.cardIds) &&
      isRecord(value.blankAnswers) &&
      Object.values(value.blankAnswers).every(
        (answer) => typeof answer === "string",
      )
    );
  }

  protected play(
    { room }: CommandContext,
    player: Player,
    game: GameRuntime,
    { cardIds, blankAnswers }: Submission,
  ) {
    const { state, flow } = room;
    if (
      state.phase !== "answering" ||
      cardIds.length !== game.blackCard.pick ||
      game.lockedPlayerIds.includes(player.id)
    )
      return false;
    const round = flow.currentRound();
    const eligible = PartyCardRules.eligibleSubmitters(
      game,
      round,
      state.players,
    );
    if (
      !eligible.includes(player.id) ||
      !PartyCardRules.submit(game, player.id, cardIds, blankAnswers)
    )
      return false;
    if (
      state.pausedTimeRemainingMs == null &&
      round.endAnsweringWhenAllPlayed &&
      eligible.every((id) => game.lockedPlayerIds.includes(id))
    )
      flow.beginReveal();
    return true;
  }
}
