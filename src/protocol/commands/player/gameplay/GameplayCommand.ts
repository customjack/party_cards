import type { Player } from "../../../../shared/players";
import type { CommandContext } from "../../Command";
import { PlayerCommand } from "../PlayerCommand";

export abstract class GameplayCommand<T = undefined> extends PlayerCommand<T> {
  protected run(context: CommandContext, player: Player, payload: T) {
    const { game, phase } = context.room.state;
    if (
      game != null &&
      phase !== "lobby" &&
      phase !== "finished" &&
      this.play(context, player, payload)
    )
      context.broadcast();
  }

  protected abstract play(
    context: CommandContext,
    player: Player,
    payload: T,
  ): boolean;
}
