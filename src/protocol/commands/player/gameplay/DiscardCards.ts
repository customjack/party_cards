import { PartyCardRules } from "../../../../engines/cards/party/PartyCardRules";
import type { Player } from "../../../../shared/players";
import type { GameRuntime } from "../../../../engines/cards/party/types";
import type { CommandContext } from "../../Command";
import { isRecord, isStringList } from "../../validation";
import { GameplayCommand } from "./GameplayCommand";

type Discard = { cardIds: string[] };

export class DiscardCards extends GameplayCommand<Discard> {
  readonly type = "DISCARD_CARDS";

  protected validate(value: unknown): value is Discard {
    return isRecord(value) && isStringList(value.cardIds);
  }

  protected play(
    { room }: CommandContext,
    player: Player,
    game: GameRuntime,
    { cardIds }: Discard,
  ) {
    return (
      room.state.phase === "answering" &&
      !player.spectator &&
      PartyCardRules.discard(game, room.flow.currentRound(), player.id, cardIds)
    );
  }
}
