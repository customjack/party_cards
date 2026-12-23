import {
  Fragment,
  type PropsWithChildren,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import type { EngineState } from "../../games/engines/GameEngine";
import type { GameSession, ConnectionState } from "../../network/session";
import { TopBar } from "../layout/TopBar";

export type RoomProps<S extends EngineState> = {
  snapshot: S;
  session: Pick<
    GameSession<S>,
    "admin" | "localPlayerId" | "getImage" | "sendCommand"
  >;
  connectionState: ConnectionState;
  onLeave: () => void;
};
export type LeaveProps = { onLeave: () => void };
export interface ActiveRoom {
  hosted: boolean;
  leave(): void;
  Screen: ComponentType<LeaveProps>;
}

export function RoomError({
  message,
  onLeave,
}: LeaveProps & { message: string }) {
  return (
    <main className="center-page">
      <TopBar />
      <div className="center-content">
        <section className="join-card panel">
          <h1>Connection problem</h1>
          <p>{message}</p>
          <button className="button primary" onClick={onLeave}>
            Back home
          </button>
        </section>
      </div>
    </main>
  );
}

// Keep each session paired with a renderer that understands its snapshot.
export function roomFor<S extends EngineState>(
  session: GameSession<S>,
  render: (props: RoomProps<S>) => ReactNode,
  WaitingFrame: ComponentType<PropsWithChildren> = Fragment,
): ActiveRoom {
  return {
    hosted: !!session.admin,
    leave: () => session.leave(),
    Screen: function RoomScreen({ onLeave }) {
      const [snapshot, setSnapshot] = useState(() => session.snapshot);
      const [error, setError] = useState("");
      const [connectionState, setConnectionState] =
        useState<ConnectionState>("connecting");
      useEffect(() => {
        const offSnapshot = session.onSnapshot(setSnapshot);
        const offError = session.onError(setError);
        const offStatus = session.onStatus(setConnectionState);
        return () => {
          offSnapshot();
          offError();
          offStatus();
        };
      }, []);
      if (error)
        return (
          <WaitingFrame>
            <RoomError message={error} onLeave={onLeave} />
          </WaitingFrame>
        );
      if (!snapshot)
        return (
          <WaitingFrame>
            <main className="center-page">
              <TopBar />
              <div className="center-content">
                <div className="spinner" />
                <h1>Connecting…</h1>
                <p>
                  {connectionState === "reconnecting"
                    ? "Trying the room again."
                    : "Finding the host."}
                </p>
              </div>
            </main>
          </WaitingFrame>
        );
      return render({ session, snapshot, onLeave, connectionState });
    },
  };
}
