import type { LobbySnapshot } from "../types";
import { roleChangeError as checkCapacity } from "../../../../../shared/seating";

export function roleChangeError(
  snapshot: LobbySnapshot,
  playerId: string,
  spectator: boolean,
) {
  const error = checkCapacity(snapshot, playerId, spectator);
  if (error || !spectator) return error;
  if (
    snapshot.game?.judgeId === playerId &&
    ["answering", "reveal", "judging"].includes(snapshot.phase) &&
    !snapshot.players.some(
      (item) => item.id !== playerId && !item.spectator && item.connected,
    )
  )
    return "Another connected player is needed to take over as judge.";
  return null;
}
