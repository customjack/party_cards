import {
  type GameRuntime,
  type LobbySnapshot,
} from "../../../../../engines/cards/party/types";
import { ReactionBreakdown } from "../reactions/ReactionBreakdown";

export function Leaderboard({
  ranking,
  players,
  reactionTotals,
}: {
  ranking: [string, number][];
  players: LobbySnapshot["players"];
  reactionTotals: GameRuntime["reactionTotals"];
}) {
  return (
    <div className="leaderboard">
      {ranking.map(([id, score], index) => (
        <div className={index === 0 ? "winner" : ""} key={id}>
          <span>{index + 1}</span>
          <div className="leaderboard-player">
            <b>
              {players.find((player) => player.id === id)?.name ?? "Player"}
            </b>
            <ReactionBreakdown totals={reactionTotals[id]} />
          </div>
          <strong>{score}</strong>
        </div>
      ))}
    </div>
  );
}
