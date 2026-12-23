import type { Player } from "../../../../shared/players";
import type { GameRuntime } from "../../../../engines/cards/party/types";
import type { CommandContext } from "../../Command";
import { isRecord } from "../../validation";
import { GameplayCommand } from "./GameplayCommand";

type Winner = { playerId: string };

export class ChooseWinner extends GameplayCommand<Winner> {
  readonly type = "CHOOSE_WINNER";

  protected validate(value: unknown): value is Winner {
    return isRecord(value) && typeof value.playerId === "string";
  }

  protected play(
    { room }: CommandContext,
    player: Player,
    game: GameRuntime,
    { playerId }: Winner,
  ) {
    if (
      room.state.phase !== "judging" ||
      player.spectator ||
      player.id !== game.judgeId ||
      !Object.hasOwn(game.submissions, playerId) ||
      !room.engine.rules.chooseWinner(
        game,
        playerId,
        room.engine.currentRound().winnerPoints,
      )
    )
      return false;
    room.engine.phases.advance();
    return true;
  }
}
