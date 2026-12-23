import { GameTitle } from "../../../../ui/layout/TopBar";
import { PersonalSettingsButton } from "../personal/PersonalSettings";
import { Trophy, Pause, X } from "lucide-react";
import { useContext, useRef } from "react";
import { type LobbySnapshot } from "../../../../engines/cards/party/types";
import type { ConnectionState } from "../../../../network/session";
import type { RoomAdmin } from "../../../../server/GameServer";
import { isTimerPaused } from "../../../../engines/clock/timer";
import { ScoreProgress } from "./scores/ScoreProgress";
import { AdminControls } from "./AdminControls";
import { Leaderboard } from "./scores/Leaderboard";

export function Header({
  snapshot,
  seconds,
  connectionState,
  onKick,
  onStop,
  admin,
}: {
  snapshot: LobbySnapshot;
  seconds: number | null;
  connectionState: ConnectionState;
  onKick?: (playerId: string) => void;
  onStop?: () => void;
  admin?: RoomAdmin<LobbySnapshot>;
}) {
  const scoreboard = useRef<HTMLDialogElement>(null);
  const title = useContext(GameTitle);
  const paused = isTimerPaused(snapshot);
  return (
    <header className="game-header">
      <b>{title.toUpperCase()}</b>
      <span className="stage-name">
        {snapshot.settings.rounds[snapshot.game!.roundIndex].name}
      </span>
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
              <Pause size={16} aria-hidden="true" /> <span>Paused ·</span>
            </>
          )}
          {seconds}
        </strong>
      )}
      <span className="game-room">ROOM {snapshot.roomCode}</span>
      <div className="game-actions">
        <button
          className="scoreboard-trigger"
          aria-label="Scoreboard"
          title="Scoreboard"
          type="button"
          aria-haspopup="dialog"
          onClick={() => scoreboard.current?.showModal()}
        >
          <Trophy aria-hidden="true" /> <span>Scoreboard</span>
        </button>
        {admin && onStop && onKick && (
          <AdminControls
            snapshot={snapshot}
            admin={admin}
            onStop={onStop}
            onKick={onKick}
          />
        )}
        <PersonalSettingsButton />
      </div>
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
