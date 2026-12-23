import {
  Fragment,
  type PropsWithChildren,
  type ComponentType,
  type ReactNode,
} from "react";
import type { EngineState } from "../engines/GameEngine";
import type { GameDefinition } from "./GameDefinition";
import type { ProfilePayload } from "../shared/players";
import { HostSession } from "../network/session";
import {
  roomFor,
  RoomError,
  type ActiveRoom,
  type RoomProps,
} from "../ui/application/RoomScreen";
import { GameTitle, TopBarAction } from "../ui/layout/TopBar";

export type BackProps = { onBack: () => void };
type GuestProps = Omit<RoomProps<EngineState>, "session"> & {
  session: Omit<RoomProps<EngineState>["session"], "admin">;
};

export interface GamePlugin {
  id: string;
  title: string;
  Frame: ComponentType<PropsWithChildren>;
  homeClass?: string;
  Heading?: ComponentType;
  Artwork?: ComponentType;
  editor?: { description: string; open(): Promise<ComponentType<BackProps>> };
  host(profile: ProfilePayload): Promise<ActiveRoom>;
  guest(props: GuestProps): ReactNode;
}

export interface GamePluginOptions<S extends EngineState, R, Store> {
  definition: GameDefinition<S, R>;
  Provider?: ComponentType<PropsWithChildren>;
  SettingsButton?: ComponentType;
  title: string;
  homeClass?: string;
  Heading?: ComponentType;
  Artwork?: ComponentType;
  load(): Promise<Store>;
  resources(store: Store): R[];
  accepts(snapshot: EngineState): snapshot is S;
  Room: ComponentType<RoomProps<S> & { store?: Store }>;
  editor?: {
    description: string;
    Screen: ComponentType<BackProps & { store: Store }>;
  };
}

// Capture the typed game, resources and views before adding it to a mixed catalog.
export function defineGamePlugin<S extends EngineState, R, Store>(
  options: GamePluginOptions<S, R, Store>,
): GamePlugin {
  const { definition, title, Heading, Artwork, Room, editor } = options;
  const id = definition.config.id;
  const Provider = options.Provider ?? Fragment;
  function Frame({ children }: PropsWithChildren) {
    return (
      <GameTitle.Provider value={title}>
        <TopBarAction.Provider value={options.SettingsButton}>
          <Provider>{children}</Provider>
        </TopBarAction.Provider>
      </GameTitle.Provider>
    );
  }
  return {
    id,
    Frame,
    title,
    Heading,
    Artwork,
    homeClass: options.homeClass,
    editor: editor && {
      description: editor.description,
      async open() {
        const store = await options.load();
        return function GameEditor(props) {
          return <editor.Screen {...props} store={store} />;
        };
      },
    },
    async host(profile) {
      const store = await options.load();
      const session = new HostSession(
        definition,
        profile,
        structuredClone(definition.config.defaults),
        options.resources(store),
      );
      return roomFor(session, (props) => <Room {...props} store={store} />);
    },
    guest({ snapshot, ...props }) {
      if (!options.accepts(snapshot))
        return (
          <RoomError
            message="This version of the game cannot display the room."
            onLeave={props.onLeave}
          />
        );
      return (
        <Frame>
          <Room {...props} snapshot={snapshot} />
        </Frame>
      );
    },
  };
}
