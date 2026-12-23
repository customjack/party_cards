import { TopBar } from "../layout/TopBar";
import { CinematicViewport } from "./viewport/CinematicViewport";
import { usePersonalSettings } from "../personal/PersonalSettings";
import { presentationFor } from "../engines/cardPresentations";
import { Header } from "./Header";
import { useGameScreen } from "./hooks/useGameScreen";
import type { GameViewProps } from "./GameScreenProps";

export function GameView(props: GameViewProps) {
  const { snapshot, session, connectionState } = props;
  const { preferences } = usePersonalSettings();
  const screen = useGameScreen(snapshot, session);
  const phase = snapshot.phase;
  if (phase === "lobby") return null;
  const { View, className, header } = presentationFor(snapshot.settings).phases[
    phase
  ];
  return (
    <main
      className={(preferences.cinematic ? "cinematic-mode " : "") + className}
    >
      {header === "topbar" ? (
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
        <View {...props} screen={screen} />
      </CinematicViewport>
    </main>
  );
}
