import { type Player } from "../../../shared/players";
import {
  REACTIONS,
  type GameRuntime,
  type Reaction,
} from "../../../engines/cards/party/types";
import type { PartyCardGameEngine } from "../../../engines/cards/party/PartyCardGameEngine";
import { isRecord } from "../../../protocol/commands/validation";
import { PartyCommand } from "./PartyCommand";

export class ReactToCards extends PartyCommand<Reaction> {
  readonly type = "REACT";

  protected validate(value: unknown): value is Reaction {
    return (
      isRecord(value) &&
      typeof value.targetPlayerId === "string" &&
      REACTIONS.some((item) => item.id === value.reaction)
    );
  }

  protected apply(
    engine: PartyCardGameEngine,
    player: Player,
    _game: GameRuntime,
    choice: Reaction,
  ) {
    return engine.rules.reactions.react(engine.state, player, choice);
  }
}
