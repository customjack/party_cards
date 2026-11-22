import type { LobbySnapshot } from "../../domain/types";
import type {
  ClientSession,
  HostSession,
  ConnectionState,
} from "../../network/session";
import type { useGameScreen } from "./useGameScreen";

export type GameViewProps = {
  snapshot: LobbySnapshot;
  session: HostSession | ClientSession;
  isHost: boolean;
  connectionState: ConnectionState;
  onLeave: () => void;
};
export type GameScreenProps = GameViewProps & {
  screen: ReturnType<typeof useGameScreen>;
};
