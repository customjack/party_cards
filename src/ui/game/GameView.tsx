import { TopBar } from "../layout/TopBar";
import { CinematicViewport } from "./viewport/CinematicViewport";
import { usePersonalSettings } from "../personal/PersonalSettings";
import { AnsweringView } from "./views/AnsweringView";
import { JudgingView } from "./views/JudgingView";
import { GameResultsView } from "./views/GameResultsView";
import { Header } from "./Header";
import { useGameScreen } from "./hooks/useGameScreen";
import type { GameViewProps } from "./GameScreenProps";

export function GameView(props: GameViewProps) {
  const { snapshot, session, connectionState } = props;
  const { preferences } = usePersonalSettings();
  const screen = useGameScreen(snapshot, session);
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
      {phase === "finished" ? (
        <TopBar />
      ) : (
        <Header
          snapshot={snapshot}
          seconds={screen.seconds}
          connectionState={connectionState}
          onKick={screen.kickPlayer}
          onStop={screen.stopGame}
          admin={screen.admin}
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
