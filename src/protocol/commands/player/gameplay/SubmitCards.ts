import { CardGameEngine } from "../../../../domain/game/gameEngine";
import type { GameRuntime, Player } from "../../../../domain/types";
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
    const eligible = CardGameEngine.eligibleSubmitters(
      game,
      round,
      state.players,
    );
    if (
      !eligible.includes(player.id) ||
      !CardGameEngine.submit(game, player.id, cardIds, blankAnswers)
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
