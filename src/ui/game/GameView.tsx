import { TopBar } from "../layout/TopBar";
import { CinematicViewport } from "./viewport/CinematicViewport";
import { usePersonalSettings } from "../personal/PersonalSettings";
import { presentationFor } from "../engines/cardPresentations";
import { Header } from "./Header";
import { useGameScreen } from "./hooks/useGameScreen";
import type { GameViewProps } from "./GameScreenProps";

export function GameView(props: GameViewProps) {
  if (props.snapshot.phase === "lobby" || !props.snapshot.game) return null;
  return <ActiveGame {...props} phase={props.snapshot.phase} />;
}

function ActiveGame({
  phase,
  ...props
}: GameViewProps & {
  phase: Exclude<GameViewProps["snapshot"]["phase"], "lobby">;
}) {
  const { snapshot, session, connectionState } = props;
  const { preferences } = usePersonalSettings();
  const presentation = presentationFor(snapshot.settings);
  const screen = useGameScreen(snapshot, session, presentation);
  const { View, className, header } = presentation.phases[phase];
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
