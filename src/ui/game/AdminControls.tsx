import { roleChangeError } from "../../engines/cards/party/rules/seating";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Settings2, X } from "lucide-react";
import type { LobbySnapshot } from "../../engines/cards/party/types";
import { isTimerPaused } from "../../engines/clock/timer";
import type { RoomAdmin } from "../../server/GameServer";

export function AdminControls({
  snapshot,
  admin,
  onStop,
  onKick,
}: {
  snapshot: LobbySnapshot;
  admin: RoomAdmin<LobbySnapshot>;
  onStop: () => void;
  onKick: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [message, setMessage] = useState("");
  const paused = isTimerPaused(snapshot);
  const connected = snapshot.players.filter(
    (player) => player.connected && !player.isHost,
  );
  const seats = snapshot.players.filter(
    (player) => !player.isHost && !player.spectator && player.id !== sourceId,
  );
  const source = connected.find((player) => player.id === sourceId);
  const target = seats.find((player) => player.id === targetId);
  const advanceLabel = {
    answering: "Reveal answers now",
    reveal: "Start judging now",
    judging: "Pick a random winner",
    results: "Continue past results",
    scoreboard: "Start next hand or stage",
    lobby: "Continue",
    finished: "Continue",
  }[snapshot.phase];
  return (
    <>
      <button
        className="scoreboard-trigger"
        aria-label="Admin controls"
        title="Admin controls"
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Settings2 aria-hidden="true" /> <span>Admin controls</span>
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          className="scoreboard-dialog admin-dialog"
          aria-labelledby="admin-title"
        >
          <div className="section-heading">
            <h2 id="admin-title">Admin controls</h2>
            <button
              className="button secondary"
              aria-label="Close admin controls"
              onClick={() => dialog.current?.close()}
              autoFocus
            >
              <X />
            </button>
          </div>
          <section>
            <h3>Timer &amp; game flow</h3>
            <p>
              {paused
                ? "Timer paused for everyone."
                : "The timer keeps running while this menu is open."}{" "}
              Players can still play cards and choose a winner while the timer
              is paused.
            </p>
            <div className="button-row">
              <button
                className="button secondary"
                onClick={() =>
                  paused ? admin.resumeTimer() : admin.pauseTimer()
                }
              >
                {paused ? "Resume timer" : "Pause timer"}
              </button>
              <button
                className="button secondary"
                onClick={() => admin.addTime()}
              >
                Add 30 seconds
              </button>
              <button
                className="button secondary"
                onClick={() => {
                  if (
                    confirm(
                      `${advanceLabel}? This advances the game for everyone.`,
                    )
                  )
                    admin.advancePhase();
                }}
              >
                {advanceLabel}
              </button>
            </div>
          </section>
          <section>
            <h3>Scores &amp; players</h3>
            <p>
              Set a player's total score. Score targets are checked when results
              finish.
            </p>
            {snapshot.players.map((player) => (
              <div className="admin-player" key={player.id}>
                <div>
                  <b>{player.name}</b>
                  <small>
                    {player.connected ? "Connected" : "Disconnected"}
                    {player.waitingForNextHand
                      ? " · Joining next hand"
                      : player.spectator
                        ? " · Spectator"
                        : ""}
                  </small>
                </div>
                {Object.hasOwn(snapshot.game!.scores, player.id) && (
                  <ScoreEditor
                    name={player.name}
                    score={snapshot.game!.scores[player.id]}
                    onSave={(score) => admin.setPlayerScore(player.id, score)}
                  />
                )}
                <button
                  className="button secondary compact"
                  disabled={
                    !player.connected ||
                    Boolean(
                      roleChangeError(
                        snapshot,
                        player.id,
                        player.waitingForNextHand ? true : !player.spectator,
                      ),
                    )
                  }
                  title={
                    roleChangeError(
                      snapshot,
                      player.id,
                      player.waitingForNextHand ? true : !player.spectator,
                    ) ?? undefined
                  }
                  onClick={() =>
                    admin.setPlayerSpectator(
                      player.id,
                      player.waitingForNextHand ? true : !player.spectator,
                    )
                  }
                >
                  {player.waitingForNextHand
                    ? "Cancel player seat"
                    : player.spectator
                      ? "Join next hand"
                      : "Make spectator"}
                </button>
                {!player.isHost && (
                  <button
                    className="button secondary compact"
                    onClick={() => onKick(player.id)}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </section>
          <section>
            <h3>Reassign a seat</h3>
            <p>
              The connected player takes over the seat's name, hand, score, and
              judge role. Their previous active seat stays disconnected. The
              previous connection is removed, even if it still appears online.
              Its owner cannot automatically reclaim the assigned seat.
            </p>
            <div className="settings-grid">
              <label className="mini-field">
                <span>Connected player</span>
                <select
                  value={source ? sourceId : ""}
                  onChange={(event) => {
                    setSourceId(event.target.value);
                    setMessage("");
                  }}
                >
                  <option value="">Choose a player</option>
                  {connected.map((player) => (
                    <option key={player.id} value={player.id}>
                      {player.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="mini-field">
                <span>Seat to take over</span>
                <select
                  value={target ? targetId : ""}
                  onChange={(event) => {
                    setTargetId(event.target.value);
                    setMessage("");
                  }}
                >
                  <option value="">Choose a seat</option>
                  {seats.map((player) => (
                    <option key={player.id} value={player.id}>
                      {player.name} ·{" "}
                      {player.connected ? "Connected" : "Disconnected"}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              className="button secondary"
              disabled={!source || !target}
              onClick={() => {
                if (
                  !source ||
                  !target ||
                  !confirm(
                    `Assign ${source.name} to ${target.name}'s seat? They will use that seat's hand and score. Its current connection will be removed.`,
                  )
                )
                  return;
                if (admin.reassignPlayer(sourceId, targetId)) {
                  setSourceId("");
                  setTargetId("");
                  setMessage("Seat reassigned.");
                } else
                  setMessage(
                    "The connection or seat changed. Choose an available player and seat again.",
                  );
              }}
            >
              Assign seat
            </button>
            <p role="status">{message}</p>
          </section>
          <section>
            <h3>End this game</h3>
            <p>
              Return everyone to the lobby. Scores and hands are cleared;
              players and settings stay.
            </p>
            <button className="button secondary admin-stop" onClick={onStop}>
              Stop game
            </button>
          </section>
        </dialog>,
        document.body,
      )}
    </>
  );
}

function ScoreEditor({
  name,
  score,
  onSave,
}: {
  name: string;
  score: number;
  onSave: (score: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? String(score);
  return (
    <form
      className="admin-score"
      onSubmit={(event) => {
        event.preventDefault();
        if (
          value.trim() &&
          Number.isFinite(Number(value)) &&
          Math.abs(Number(value)) <= Number.MAX_SAFE_INTEGER
        ) {
          onSave(Number(value));
          setDraft(null);
        }
      }}
    >
      <input
        aria-label={`Score for ${name}`}
        type="number"
        step="any"
        value={value}
        onChange={(event) => setDraft(event.target.value)}
        required
      />
      <button className="button secondary compact" type="submit">
        Set score
      </button>
    </form>
  );
}
