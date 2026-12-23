import {
  type Puzzle,
  defaults,
  ClocklessPuzzle,
  move,
  puzzle,
} from "../fixtures/puzzle";
import { GameRegistry } from "../../src/games/GameDefinition";
import { GameServer } from "../../src/server/GameServer";
import { commands } from "../../src/protocol/commands";
import { partyCommands } from "../../src/games/party/commands/partyCommands";
import { it, expect, vi } from "vitest";
it("runs a game without a clock, decks or party-specific settings", () => {
  const broadcast = vi.fn();
  const engine = new ClocklessPuzzle(
    {
      roomCode: "TEST",
      players: [],
      serverTime: 0,
      phase: "lobby",
      settings: defaults,
    },
    broadcast,
  );
  engine.start();
  engine.pauseTimer();
  engine.addTime();
  engine.resumeTimer();
  engine.tick();
  expect(broadcast).not.toHaveBeenCalled();
  expect(engine.viewFor()).toMatchObject({
    phase: "solving",
    game: { remaining: 5 },
  });
  engine.advancePhase();
  engine.playAgain();
  expect(engine.viewFor().phase).toBe("lobby");
  expect(engine.viewFor().game).toBeUndefined();
});

it("hosts a different runtime and command set through the same server", () => {
  const registry = new GameRegistry<Puzzle, never>().register(puzzle);
  expect(() => registry.get("missing")).toThrow(/Unknown/);
  const definition = registry.get("puzzle");
  const host = {
    name: "Test",
    avatar: "X",
    avatarColor: "#ffffff",
    spectator: false,
  };
  const onError = vi.fn();
  const server = new GameServer({
    code: "TEST",
    definition,
    host,
    settings: definition.config.create(),
    resources: [],
    onError,
  });
  server.admin.updateSettings({ ...defaults, gameId: "party" });
  expect(onError).toHaveBeenCalledOnce();
  const send = vi.fn();
  const remote = server.connect({ send, close: vi.fn() });
  remote.receive(commands.join.create({ profile: host, resumeToken: "guest" }));
  server.admin.start();
  server.executeLocal(move.create());
  remote.receive(move.create());
  expect(server.snapshot.game?.remaining).toBe(3);
  expect(send).toHaveBeenLastCalledWith({
    type: "SNAPSHOT",
    payload: server.snapshot,
  });
  send.mockClear();
  remote.receive(partyCommands.unlockCards.create());
  server.tick();
  expect(send).not.toHaveBeenCalled();
  expect(server.snapshot.phase).toBe("solving");
});
