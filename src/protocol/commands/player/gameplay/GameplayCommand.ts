import type { Player } from "../../../../shared/players";
import type { GameRuntime } from "../../../../engines/cards/party/types";
import type { CommandContext } from "../../Command";
import { PlayerCommand } from "../PlayerCommand";

export abstract class GameplayCommand<T = undefined> extends PlayerCommand<T> {
  protected run(context: CommandContext, player: Player, payload: T) {
    const { game } = context.room.state;
    if (game && this.play(context, player, game, payload)) context.broadcast();
  }

  // Return true only when the action changed the room.
  protected abstract play(
    context: CommandContext,
    player: Player,
    game: GameRuntime,
    payload: T,
  ): boolean;
}
