import type { GameScreenProps } from "./GameScreenProps";

import { AvatarGlyph } from "../AvatarGlyph";

import { HostSession } from "../../network/session";

import { ScoreProgress } from "../ScoreProgress";
import { ScoreHistoryChart } from "../ScoreHistoryChart";

import { Leaderboard } from "./Leaderboard";

export function GameResultsView({
  snapshot,
  session,
  isHost,
  onLeave,
  screen,
}: GameScreenProps) {
  const { game, round } = screen;
  const ranking = Object.entries(game.scores).sort((a, b) => b[1] - a[1]);
  if (snapshot.phase === "finished")
    return (
      <>
        <div className="winner-burst">
          {["♣", "♦", "♠", "♥"].map((name) => (
            <AvatarGlyph key={name} name={name} />
          ))}
        </div>
        <span className="eyebrow">FINAL SCORES</span>
        <h1>
          {snapshot.players.find((player) => player.id === ranking[0]?.[0])
            ?.name ?? "Nobody"}{" "}
          wins
        </h1>
        <ScoreProgress snapshot={snapshot} />
        <Leaderboard
          ranking={ranking}
          players={snapshot.players}
          reactionTotals={game.reactionTotals}
        />
        <ScoreHistoryChart game={game} players={snapshot.players} />
        <div className="button-row">
          <button className="button secondary" onClick={onLeave}>
            Back home
          </button>
          {isHost && (
            <button
              className="button primary"
              onClick={() => (session as HostSession).playAgain()}
            >
              Play again
            </button>
          )}
        </div>
      </>
    );
  if (snapshot.phase === "scoreboard") {
    const stageComplete = game.handIndex + 1 >= round.hands;
    return (
      <>
        <section className="play-card scoreboard-card">
          <span className="eyebrow">
            {stageComplete
              ? `STAGE ${game.roundIndex + 1} COMPLETE`
              : `HAND ${game.handIndex + 1} COMPLETE`}
          </span>
          <h1>Score update</h1>
          <ScoreProgress snapshot={snapshot} />
          <Leaderboard
            ranking={ranking}
            players={snapshot.players}
            reactionTotals={game.reactionTotals}
          />
          <p>
            {stageComplete ? "Next stage" : "Next hand"} starts automatically.
          </p>
        </section>
      </>
    );
  }
  return null;
}
