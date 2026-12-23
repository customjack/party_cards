import type { Player } from "../../../shared/players";
import { Command, type CommandContext } from "../Command";

export abstract class PlayerCommand<T = undefined> extends Command<T> {
  protected execute(context: CommandContext, payload: T) {
    if (context.player?.connected) this.run(context, context.player, payload);
  }

  protected abstract run(
    context: CommandContext,
    player: Player,
    payload: T,
  ): void;
}
