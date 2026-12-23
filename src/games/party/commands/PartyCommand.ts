import type { Player } from "../../../shared/players";
import {
  GameplayCommand,
  type CommandContext,
} from "../../../protocol/commands";
import { PartyCardGameEngine } from "../../../engines/cards/party/PartyCardGameEngine";
import type { GameRuntime } from "../../../engines/cards/party/types";

export abstract class PartyCommand<T = undefined> extends GameplayCommand<T> {
  protected play({ room }: CommandContext, player: Player, payload: T) {
    const engine = room.engine;
    if (!(engine instanceof PartyCardGameEngine) || !engine.state.game)
      return false;
    return this.apply(engine, player, engine.state.game, payload);
  }
  protected abstract apply(
    engine: PartyCardGameEngine,
    player: Player,
    game: GameRuntime,
    payload: T,
  ): boolean;
}
