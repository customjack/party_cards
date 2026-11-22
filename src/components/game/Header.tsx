import { Trophy, Pause, X } from "lucide-react";
import { useRef } from "react";
import { type LobbySnapshot } from "../../domain/types";
import { HostSession, type ConnectionState } from "../../network/session";
import { isTimerPaused } from "../../domain/timer";
import { ScoreProgress } from "../ScoreProgress";
import { AdminControls } from "../AdminControls";
import { Leaderboard } from "./Leaderboard";

export function Header({
  snapshot,
  seconds,
  connectionState,
  onKick,
  onStop,
  adminSession,
}: {
  snapshot: LobbySnapshot;
  seconds: number | null;
  connectionState: ConnectionState;
  onKick?: (playerId: string) => void;
  onStop?: () => void;
  adminSession?: HostSession;
}) {
  const scoreboard = useRef<HTMLDialogElement>(null);
  const paused = isTimerPaused(snapshot);
  return (
    <header className="game-header">
      <b>PARTY CARDS</b>
      <span>{snapshot.settings.rounds[snapshot.game!.roundIndex].name}</span>
      <span className={`game-connection ${connectionState}`}>
        <i />
        {connectionState.toUpperCase()}
      </span>
      {seconds !== null && (
        <strong
          className={
            paused ? "timer paused" : seconds <= 10 ? "timer urgent" : "timer"
          }
          aria-label={`${paused ? "Timer paused, " : ""}${seconds} seconds remaining`}
        >
          {paused && (
            <>
              <Pause size={16} aria-hidden="true" /> Paused ·{" "}
            </>
          )}
          {seconds}
        </strong>
      )}
      <span>ROOM {snapshot.roomCode}</span>
      <button
        className="scoreboard-trigger"
        type="button"
        aria-haspopup="dialog"
        onClick={() => scoreboard.current?.showModal()}
      >
        <Trophy aria-hidden="true" /> Scoreboard
      </button>
      {adminSession && onStop && onKick && (
        <AdminControls
          snapshot={snapshot}
          session={adminSession}
          onStop={onStop}
          onKick={onKick}
        />
      )}
      <dialog
        ref={scoreboard}
        className="scoreboard-dialog"
        aria-labelledby="scoreboard-title"
      >
        <div className="section-heading">
          <h2 id="scoreboard-title">Scoreboard</h2>
          <button
            className="button secondary"
            onClick={() => scoreboard.current?.close()}
            aria-label="Close scoreboard"
            autoFocus
          >
            <X />
          </button>
        </div>
        <ScoreProgress snapshot={snapshot} />
        <Leaderboard
          ranking={Object.entries(snapshot.game!.scores).sort(
            (left, right) => right[1] - left[1],
          )}
          players={snapshot.players}
          reactionTotals={snapshot.game!.reactionTotals}
        />
      </dialog>
    </header>
  );
}
