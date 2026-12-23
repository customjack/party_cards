export type HostEvent<S> =
  | { type: "PONG" }
  | { type: "IMAGE"; payload: { imageId: string; data: string | null } }
  | { type: "SNAPSHOT"; payload: S }
  | { type: "ASSIGNED_PLAYER"; payload: { playerId: string } }
  | { type: "KICKED"; payload: { reason: string } }
  | { type: "REJECTED"; payload: { reason: string } };
