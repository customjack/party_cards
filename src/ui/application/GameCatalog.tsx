import { Registry } from "../../shared/Registry";
import type { GameApplication } from "./GameApplication";
import type { EngineState } from "../../games/engines/GameEngine";
import type { GameSession } from "../../network/session";
import { RoomError, roomFor } from "./RoomScreen";

export class GameCatalog extends Registry<string, GameApplication> {
  private readonly legacyId?: string;
  constructor(legacyId?: string) {
    super();
    this.legacyId = legacyId;
  }
  join(
    session: GameSession<EngineState>,
    waitingFrame?: GameApplication["Frame"],
  ) {
    return roomFor(
      session,
      ({ session: controls, ...props }) => {
        const settings = props.snapshot.settings;
        const id = settings?.gameId ?? settings?.engineId ?? this.legacyId;
        if (!id || !this.has(id))
          return (
            <RoomError
              message="This version of the app does not support the room’s game."
              onLeave={props.onLeave}
            />
          );

        return this.get(id).guest({ ...props, session: controls });
      },
      waitingFrame,
    );
  }
}
