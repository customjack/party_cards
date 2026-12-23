import { CardGameEngine } from "../../../../domain/game/gameEngine";
import type { GameRuntime, Player } from "../../../../domain/types";
import type { CommandContext } from "../../Command";
import { noPayload } from "../../validation";
import { GameplayCommand } from "./GameplayCommand";

export class UnlockCards extends GameplayCommand {
  readonly type = "UNLOCK_CARDS";
  protected validate = noPayload;

  protected play({ room }: CommandContext, player: Player, game: GameRuntime) {
    if (
      room.state.phase !== "answering" ||
      player.spectator ||
      !game.lockedPlayerIds.includes(player.id)
    )
      return false;
    CardGameEngine.unlock(game, player.id);
    return true;
  }
}
