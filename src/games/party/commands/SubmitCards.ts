import type { Player } from "../../../shared/players";
import type { GameRuntime } from "../../../engines/cards/party/types";
import type { PartyCardGameEngine } from "../../../engines/cards/party/PartyCardGameEngine";
import { isRecord, isStringList } from "../../../protocol/commands/validation";
import { PartyCommand } from "./PartyCommand";

type Submission = { cardIds: string[]; blankAnswers: Record<string, string> };

export class SubmitCards extends PartyCommand<Submission> {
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

  protected apply(
    engine: PartyCardGameEngine,
    player: Player,
    game: GameRuntime,
    { cardIds, blankAnswers }: Submission,
  ) {
    const { state } = engine;
    if (
      state.phase !== "answering" ||
      cardIds.length !== game.blackCard.pick ||
      game.lockedPlayerIds.includes(player.id)
    )
      return false;
    const round = engine.currentRound();
    const eligible = engine.rules.submissions.eligibleSubmitters(
      game,
      round,
      state.players,
    );
    if (
      !eligible.includes(player.id) ||
      !engine.rules.submissions.submit(game, player.id, cardIds, blankAnswers)
    )
      return false;
    if (
      state.pausedTimeRemainingMs == null &&
      round.endAnsweringWhenAllPlayed &&
      eligible.every((id) => game.lockedPlayerIds.includes(id))
    )
      engine.phases.advance();
    return true;
  }
}
