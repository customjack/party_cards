import type { RoomProps } from "../../../../ui/application/RoomScreen";
import type { LobbySnapshot } from "../../../../engines/cards/party/types";
import type { useGameScreen } from "./hooks/useGameScreen";
export type GameViewProps = RoomProps<LobbySnapshot>;
export type GameScreenProps = GameViewProps & {
  screen: ReturnType<typeof useGameScreen>;
};
