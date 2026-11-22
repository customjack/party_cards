import { CinematicViewport } from "./game/CinematicViewport";
import { usePersonalSettings } from "./personal/PersonalSettings";
import { AnsweringView } from "./game/AnsweringView";
import { JudgingView } from "./game/JudgingView";
import { GameResultsView } from "./game/GameResultsView";
import { Header } from "./game/Header";
import { useGameScreen } from "./game/useGameScreen";
import type { GameViewProps } from "./game/GameScreenProps";
import { HostSession } from "../network/session";

export function GameView(props: GameViewProps) {
  const { snapshot, session, isHost, connectionState } = props;
  const { preferences } = usePersonalSettings();
  const screen = useGameScreen(snapshot, session, isHost);
  const phase = snapshot.phase;
  const screenProps = { ...props, screen };
  return (
    <main
      className={
        (preferences.cinematic ? "cinematic-mode " : "") +
        (phase === "finished"
          ? "center-page finish-page"
          : phase === "scoreboard"
            ? "game-page scoreboard-page"
            : "game-page cards-game-page")
      }
    >
      {phase !== "finished" && (
        <Header
          snapshot={snapshot}
          seconds={screen.seconds}
          connectionState={connectionState}
          onKick={isHost ? screen.kickPlayer : undefined}
          onStop={isHost ? screen.stopGame : undefined}
          adminSession={isHost ? (session as HostSession) : undefined}
        />
      )}
      <CinematicViewport enabled={preferences.cinematic}>
        {phase === "answering" ? (
          <AnsweringView {...screenProps} />
        ) : phase === "finished" || phase === "scoreboard" ? (
          <GameResultsView {...screenProps} />
        ) : (
          <JudgingView {...screenProps} />
        )}
      </CinematicViewport>
    </main>
  );
}
