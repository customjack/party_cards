import type { Player } from "../../../shared/players";
import type { GameRuntime } from "../../../engines/cards/party/types";
import type { PartyCardGameEngine } from "../../../engines/cards/party/PartyCardGameEngine";
import { isRecord, isStringList } from "../../../protocol/commands/validation";
import { PartyCommand } from "./PartyCommand";

type Discard = { cardIds: string[] };

export class DiscardCards extends PartyCommand<Discard> {
  readonly type = "DISCARD_CARDS";

  protected validate(value: unknown): value is Discard {
    return isRecord(value) && isStringList(value.cardIds);
  }

  protected apply(
    engine: PartyCardGameEngine,
    player: Player,
    game: GameRuntime,
    { cardIds }: Discard,
  ) {
    return (
      engine.state.phase === "answering" &&
      !player.spectator &&
      engine.rules.discards.discard(
        game,
        engine.currentRound(),
        player.id,
        cardIds,
      )
    );
  }
}
