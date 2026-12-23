import type { Player } from "../shared/players";
import type { TimerState } from "./clock/timer";

export type RoomSettings = {
  schemaVersion: 1;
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
  selectedPackIds: string[];
  phase: "lobby" | "finished" | Phase;
  game?: Runtime;
  serverTime: number;
};
