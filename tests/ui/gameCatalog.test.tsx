import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { GameCatalog } from "../../src/ui/application/GameCatalog";
import { defineGame } from "../../src/ui/application/GameApplication";
import { GameSession } from "../../src/network/session";
import type { EngineState } from "../../src/engines/GameEngine";
import { PersonalSettingsProvider } from "../../src/ui/personal/PersonalSettings";
import { defaults, puzzle, type Puzzle } from "../fixtures/puzzle";
import App from "../../src/App";

vi.mock("peerjs", () => ({
  default: class {
    on() {}
    destroy() {}
  },
}));
beforeEach(() => {
  vi.stubGlobal("window", {
    matchMedia: () => ({ matches: false }),
    setInterval,
    clearInterval,
  });
});
afterEach(() => vi.unstubAllGlobals());

const load = vi.fn(async () => ({}));
function game(id: string, moves: number) {
  const preset = { ...defaults, gameId: id, moves };
  return defineGame({
    definition: {
      ...puzzle,
      config: {
        ...puzzle.config,
        id,
        defaults: preset,
        storageKey: id,
        create: () => ({ ...preset }),
        normalize: (value) => ({ ...preset, ...value, gameId: id }),
      },
    },
    title: id,
    load,
    resources: (): never[] => [],
    accepts: (state): state is Puzzle => "moves" in state.settings,
    Room: ({ snapshot, session }) => (
      <p>
        {id} {session.admin ? "host" : "guest"} {snapshot.settings.moves}
      </p>
    ),
  });
}
class Guest extends GameSession<EngineState> {
  localPlayerId = "seat";
  sendCommand() {}
  async getImage() {
    return undefined;
  }
  destroy() {}
  override get snapshot(): EngineState {
    return this.state;
  }
  state: EngineState = {
    roomCode: "TEST",
    players: [],
    settings: defaults,
    serverTime: 0,
    phase: "lobby",
  };
}
it("runs two games with independent settings and screens over the same engine", async () => {
  const catalog = new GameCatalog()
    .register(game("short", 3))
    .register(game("long", 9));
  const home = renderToStaticMarkup(
    <PersonalSettingsProvider>
      <App catalog={catalog} />
    </PersonalSettingsProvider>,
  );
  expect(home).toContain('value="long"');
  expect(home).not.toContain("Editor");
  for (const [id, moves] of [
    ["short", 3],
    ["long", 9],
  ] as const) {
    const room = await catalog
      .get(id)
      .host({
        name: "Host",
        avatar: "✦",
        avatarColor: "#ffffff",
        spectator: false,
      });
    try {
      expect(
        renderToStaticMarkup(<room.Screen onLeave={() => {}} />),
      ).toContain(id + " host " + moves);
    } finally {
      room.leave();
    }
  }
});
it("routes by the host game ID without loading local resources or granting admin", () => {
  load.mockClear();
  const catalog = new GameCatalog("short")
    .register(game("short", 3))
    .register(game("long", 9));
  const client = new Guest();
  const render = () => {
    const { Screen } = catalog.join(client);
    return renderToStaticMarkup(
      <PersonalSettingsProvider>
        <Screen onLeave={() => {}} />
      </PersonalSettingsProvider>,
    );
  };
  client.state.settings = { ...defaults, gameId: "long" };
  expect(render()).toContain("long guest 5");
  client.state.settings = { ...defaults, gameId: undefined, engineId: "long" };
  expect(render()).toContain("long guest 5");
  client.state.settings = { ...defaults, gameId: undefined };
  expect(render()).toContain("short guest 5");
  client.state.settings = { ...defaults, gameId: "unknown" };
  expect(render()).toContain("does not support");
  const { moves, ...wrong } = defaults;
  client.state.settings = { ...wrong, gameId: "long" };
  expect(render()).toContain("cannot display");
  expect(load).not.toHaveBeenCalled();
});
