import type { LobbySnapshot } from "../../domain/types";
import type { GameSession, ConnectionState } from "../../network/session";
import type { useGameScreen } from "./hooks/useGameScreen";

export type GameViewProps = {
  snapshot: LobbySnapshot;
  session: GameSession;
  connectionState: ConnectionState;
  onLeave: () => void;
};
export type GameScreenProps = GameViewProps & {
  screen: ReturnType<typeof useGameScreen>;
};
