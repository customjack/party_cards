import type { LobbySnapshot } from "../domain/types";

export type HostEvent =
  | { type: "PONG" }
  | { type: "IMAGE"; payload: { imageId: string; data: string | null } }
  | { type: "SNAPSHOT"; payload: LobbySnapshot }
  | { type: "ASSIGNED_PLAYER"; payload: { playerId: string } }
  | { type: "KICKED"; payload: { reason: string } }
  | { type: "REJECTED"; payload: { reason: string } };
