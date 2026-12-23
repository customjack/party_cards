import type { RoomState } from "../../../../engines/state";
import type { GameSettings } from "./settings";
import type { GameRuntime } from "./runtime";
export type PartyPhase =
  | "answering"
  | "reveal"
  | "judging"
  | "results"
  | "scoreboard";
export type LobbySnapshot = RoomState<GameSettings, GameRuntime, PartyPhase> & {
  selectedPackIds: string[];
};
