import {
  EngineRegistry,
  type EngineDefinition,
} from "../../src/engines/EngineRegistry";
import { GameServer } from "../../src/server/GameServer";
import {
  commands,
  GameplayCommand,
  type CommandContext,
} from "../../src/protocol/commands";
import { partyCommands } from "../../src/engines/cards/party/commands/partyCommands";
import { it, expect, vi } from "vitest";
import { GameEngine } from "../../src/engines/GameEngine";
import type { RoomSettings, RoomState } from "../../src/engines/state";

type Puzzle = RoomState<
  RoomSettings & { moves: number },
  { remaining: number },
  "solving"
>;

const defaults: Puzzle["settings"] = {
  schemaVersion: 1,
  engineId: "puzzle",
  id: "test",
  name: "test",
  moves: 5,
  maxPlayers: 2,
  maxSpectators: 0,
  allowSpectators: false,
  lateJoin: false,
  takeoverDisconnectedPlayers: false,
  fullRoomFallback: "reject",
};
class ClocklessPuzzle extends GameEngine<Puzzle> {
  start() {
    this.state.game = { remaining: this.state.settings.moves };
    this.state.phase = "solving";
  }
  useMove() {
    if (!this.state.game || this.state.game.remaining === 0) return false;
    this.state.game.remaining--;
    return true;
  }
  advancePhase() {
    this.state.phase = "finished";
  }
  viewFor() {
    return structuredClone(this.state);
  }
}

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

class Move extends GameplayCommand {
  readonly type = "puzzle:move";
  protected validate(payload: unknown): payload is undefined {
    return payload === undefined;
  }
  protected play({ room }: CommandContext) {
    return room.engine instanceof ClocklessPuzzle && room.engine.useMove();
  }
}

it("hosts a different runtime and command set through the same server", () => {
  const move = new Move();
  const puzzle: EngineDefinition<Puzzle, never> = {
    config: {
      id: "puzzle",
      defaults,
      storageKey: "puzzle-v1",
      create: () => structuredClone(defaults),
      normalize: (value) => ({ ...defaults, ...value }),
      validate: () => [],
    },
    commands: [move],
    create: (state, _, broadcast) => new ClocklessPuzzle(state, broadcast),
  };
  const registry = new EngineRegistry<Puzzle, never>().register(puzzle);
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
  server.admin.updateSettings({ ...defaults, engineId: "party" });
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
