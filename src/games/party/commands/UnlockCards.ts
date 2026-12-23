import type { Player } from "../../../shared/players";
import type { GameRuntime } from "../engine/types";
import type { PartyCardGameEngine } from "../engine/PartyCardGameEngine";
import { noPayload } from "../../../protocol/commands/validation";
import { PartyCommand } from "./PartyCommand";

export class UnlockCards extends PartyCommand {
  readonly type = "UNLOCK_CARDS";
  protected validate = noPayload;

  protected apply(
    engine: PartyCardGameEngine,
    player: Player,
    game: GameRuntime,
  ) {
    if (
      engine.state.phase !== "answering" ||
      player.spectator ||
      !game.lockedPlayerIds.includes(player.id)
    )
      return false;
    engine.rules.submissions.unlock(game, player.id);
    return true;
  }
}
