import type { Player } from "../../shared/players";
import type { TimerState } from "./clock/timer";

export type RoomSettings = {
  gameId?: string;
  /** Older hosts used this field for the game identifier. */
  engineId?: string;
  schemaVersion: number;
  id: string;
  name: string;
  maxPlayers: number;
  maxSpectators: number;
  allowSpectators: boolean;
  lateJoin: boolean;
  takeoverDisconnectedPlayers: boolean;
  fullRoomFallback: "spectator" | "reject";
};

export type RoomState<
  Settings extends RoomSettings,
  Runtime,
  Phase extends string,
> = TimerState & {
  roomCode: string;
  players: Player[];
  settings: Settings;
  phase: "lobby" | "finished" | Phase;
  game?: Runtime;
  serverTime: number;
};
