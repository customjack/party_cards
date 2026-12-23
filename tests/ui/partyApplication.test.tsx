import {games} from "../../src/games/installed";
import { partyPlugin } from "../../src/games/party/plugin";
import { afterEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createCardApplication } from "../../src/games/party/application";
import { createPartyGame, partyGame } from "../../src/games/party/definition";
import { createPartyConfig } from "../../src/games/party/config/partyConfig";
import { defaultGameTemplate } from "../../src/games/party/config/defaults";
import { starterPack } from "../../src/games/party/packs/builtIns";
import { PartyCardGameEngine } from "../../src/games/party/engine/PartyCardGameEngine";
import type { LobbySnapshot } from "../../src/games/party/engine/types";

afterEach(() => vi.unstubAllGlobals());

it("uses one card engine with independent presets and a replacement answering screen", () => {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  const defaults = structuredClone(defaultGameTemplate);
  defaults.gameId = "quick";
  defaults.rounds[0].handSize = 6;
  const config = createPartyConfig(defaults, "quick-preset");
  const definition = createPartyGame(config);
  const app = createCardApplication({
    definition,
    title: "Quick Play",
    views: {
      phases: {
        answering: {
          View: ({ screen }) => <p>Quick hand of {screen.round.handSize}</p>,
          className: "quick",
          header: "topbar",
          advanceLabel: "Finish",
        },
      },
    },
  });
  expect(app.id).toBe("quick");
  expect(
    config.normalize({ ...partyGame.config.create(), engineId: "party" }),
  ).toMatchObject({ gameId: "quick" });
  expect(config.create().rounds[0].handSize).toBe(6);
  expect(partyGame.config.defaults.rounds[0].handSize).toBe(10);
  const lobby = {
    roomCode: "ABCDEF",
    phase: "lobby" as const,
    serverTime: 0,
    players: [
      {
        id: "host",
        name: "Host",
        avatar: "✦",
        avatarColor: "#ffffff",
        isHost: true,
        connected: true,
        spectator: false,
      },
    ],
  };
  const makeEngine = (game: typeof partyGame) =>
    game.createEngine(
      { ...lobby, settings: game.config.create() },
      [starterPack],
      () => {},
    );
  const engine = makeEngine(definition);
  expect(engine).toBeInstanceOf(PartyCardGameEngine);
  expect(makeEngine(partyGame)).toBeInstanceOf(PartyCardGameEngine);
  engine.start();
  const render = (snapshot: LobbySnapshot) =>
    renderToStaticMarkup(
      app.guest({
        snapshot,
        connectionState: "connected",
        onLeave: () => {},
        session: {
          localPlayerId: "host",
          getImage: async () => undefined,
          sendCommand: () => {},
        },
      }),
    );
  const snapshot = engine.viewFor("host");
  const html=render(snapshot);
  expect(html).toContain('data-game="quick"');
  expect(html).toContain("Quick hand of 6");
  expect(html).toContain("QUICK PLAY");
  expect(render({ ...snapshot, game: undefined })).toContain("cannot display");
  expect(games.get("party")).toBe(partyPlugin);
  expect(games.has("quick")).toBe(false);
});
