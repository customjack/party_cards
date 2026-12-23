import type { RoomSettings } from "../games/engines/state";
import type { Player } from "./players";

export function roleChangeError(
  snapshot: { players: Player[]; settings: RoomSettings },
  playerId: string,
  spectator: boolean,
) {
  const player = snapshot.players.find((item) => item.id === playerId);
  if (!player) return "Player not found.";
  if (player.spectator === spectator) return null;
  if (spectator) {
    if (!snapshot.settings.allowSpectators) return "Spectators are disabled.";
    if (
      snapshot.players.filter((item) => item.spectator).length >=
      snapshot.settings.maxSpectators
    )
      return "The spectator seats are full.";
  } else if (
    !player.waitingForNextHand &&
    snapshot.players.filter(
      (item) => !item.spectator || item.waitingForNextHand,
    ).length >= snapshot.settings.maxPlayers
  ) {
    return "The player seats are full.";
  }
  return null;
}
