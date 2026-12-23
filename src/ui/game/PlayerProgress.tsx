import { Check } from "lucide-react";
import { type LobbySnapshot } from "../../engines/cards/party/types";
import { Avatar } from "../profile/Avatar";

export function PlayerProgress({ snapshot }: { snapshot: LobbySnapshot }) {
  const game = snapshot.game!,
    round = snapshot.settings.rounds[game.roundIndex];
  return (
    <div className="player-progress">
      {snapshot.players
        .filter(
          (player) =>
            !player.spectator &&
            (round.allowJudgeToSubmit || player.id !== game.judgeId),
        )
        .map((player) => {
          const ready = game.lockedPlayerIds.includes(player.id);
          return (
            <div
              className={`player-status ${ready ? "done" : "working"}`}
              key={player.id}
            >
              <Avatar
                name={player.avatar}
                color={player.avatarColor}
                size="sm"
              />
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
