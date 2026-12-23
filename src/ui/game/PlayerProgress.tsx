import { Check } from "lucide-react";
import type { PartyTurn } from "../../engines/cards/party/snapshots/PartyTurn";
import { Avatar } from "../profile/Avatar";

export function PlayerProgress({ turn }: { turn: PartyTurn }) {
  const { game, answeringPlayers } = turn;
  return (
    <div className="player-progress">
      {answeringPlayers.map((player) => {
        const ready = game.lockedPlayerIds.includes(player.id);
        return (
          <div
            className={`player-status ${ready ? "done" : "working"}`}
            key={player.id}
          >
            <Avatar name={player.avatar} color={player.avatarColor} size="sm" />
            <span className="player-status-copy">
              <b>{player.name}</b>
              <small>{ready ? "Ready" : "Choosing cards"}</small>
            </span>
            {ready && <Check aria-hidden />}
          </div>
        );
      })}
    </div>
  );
}
