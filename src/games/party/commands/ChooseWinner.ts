import type { Player } from "../../../shared/players";
import type { GameRuntime } from "../../../engines/cards/party/types";
import type { PartyCardGameEngine } from "../../../engines/cards/party/PartyCardGameEngine";
import { isRecord } from "../../../protocol/commands/validation";
import { PartyCommand } from "./PartyCommand";

type Winner = { playerId: string };

export class ChooseWinner extends PartyCommand<Winner> {
  readonly type = "CHOOSE_WINNER";

  protected validate(value: unknown): value is Winner {
    return isRecord(value) && typeof value.playerId === "string";
  }

  protected apply(
    engine: PartyCardGameEngine,
    player: Player,
    game: GameRuntime,
    { playerId }: Winner,
  ) {
    if (
      engine.state.phase !== "judging" ||
      player.spectator ||
      player.id !== game.judgeId ||
      !Object.hasOwn(game.submissions, playerId) ||
      !engine.rules.submissions.chooseWinner(
        game,
        playerId,
        engine.currentRound().winnerPoints,
      )
    )
      return false;
    engine.phases.advance();
    return true;
  }
}
