import { partyGame } from "../../src/engines/cards/party/definition";
import { partyCommands } from "../../src/engines/cards/party/commands/partyCommands";
import type {
  LobbySnapshot,
  CardPack,
} from "../../src/engines/cards/party/types";
import { describe, expect, it, vi } from "vitest";
import { starterPack } from "../../src/engines/cards/party/packs/builtIns";
import { defaultGameTemplate } from "../../src/engines/cards/party/config/defaults";
import type { Player } from "../../src/shared/players";
import { GameServer, type ServerOptions } from "../../src/server/GameServer";
import type { HostEvent } from "../../src/protocol/events";
import { PlayerActions } from "../../src/engines/cards/party/commands/PlayerActions";
import {
  commands,
  createCommandRegistry,
  PlayerCommand,
  type CommandContext,
} from "../../src/protocol/commands";

const profile = {
  name: "Guest",
  avatar: "✦",
  avatarColor: "#ffc83d",
  spectator: false,
};

function createServer(
  options: Partial<ServerOptions<LobbySnapshot, CardPack>> = {},
) {
  const settings = structuredClone(defaultGameTemplate);
  Object.assign(settings.rounds[0], {
    allowBlankCards: false,
    allowJudgeToSubmit: true,
    endAnsweringWhenAllPlayed: false,
  });
  return new GameServer({
    code: "ABCDEF",
    host: { ...profile, name: "Host" },
    settings,
    definition: partyGame,
    resources: [starterPack],
    ...options,
  });
}

function connect(server: GameServer<LobbySnapshot, CardPack>) {
  const events: HostEvent<LobbySnapshot>[] = [];
  const close = vi.fn();
  const endpoint = server.connect({
    send: (event) => events.push(event),
    close,
  });
  return {
    ...endpoint,
    close,
    events,
    player: new PlayerActions(endpoint.receive),
    join: (resumeToken = "token") =>
      endpoint.receive(commands.join.create({ profile, resumeToken })),
    snapshot: () => events.filter((e) => e.type === "SNAPSHOT").at(-1)!.payload,
    id: () =>
      events.filter((e) => e.type === "ASSIGNED_PLAYER").at(-1)!.payload
        .playerId,
  };
}

describe("room command boundary", () => {
  it("withholds snapshots and actions until admission, including after a rejected join", () => {
    const server = createServer({
      settings: { ...defaultGameTemplate, allowSpectators: false },
    });
    const client = connect(server);
    client.receive(commands.requestSnapshot.create());
    client.player.updateProfile({ ...profile, name: "No seat" });
    client.receive(
      commands.join.create({
        profile: { ...profile, spectator: true },
        resumeToken: "test",
      }),
    );
    server.broadcast();
    client.receive(commands.requestSnapshot.create());
    expect(client.events.map((event) => event.type)).toEqual(["REJECTED"]);
    expect(server.snapshot.players).toHaveLength(1);
  });

  it("uses the same game commands locally and remotely with a server-bound actor", () => {
    const server = createServer();
    const host = new PlayerActions((message) => server.executeLocal(message));
    const client = connect(server);
    client.join();
    server.admin.start();
    const game = client.snapshot().game!;
    const id = client.id();
    expect(game.hands.host).toEqual([]);
    expect(server.snapshot.game!.hands[id]).toEqual([]);
    const ids = game.hands[id]
      .slice(0, game.blackCard.pick)
      .map((card) => card.id);
    client.receive({
      ...partyCommands.submitCards.create({ cardIds: ids, blankAnswers: {} }),
      playerId: "host",
    });
    expect(server.snapshot.game!.lockedPlayerIds).toEqual([id]);
    server.admin.advancePhase();
    server.admin.advancePhase();
    client.player.chooseWinner(id);
    expect(server.snapshot.phase).toBe("judging");
    host.chooseWinner(id);
    expect(client.snapshot().game!.winnerId).toBe(id);
    expect(client.snapshot().phase).toBe("results");
  });

  it("ignores malformed or unknown messages and remote admin actions", () => {
    const server = createServer();
    const client = connect(server);
    for (const message of [
      null,
      {},
      { type: "JOIN" },
      { type: "JOIN", payload: { profile: null } },
    ])
      client.receive(message);
    expect(client.events).toEqual([]);
    client.join();
    server.admin.start();
    const before = server.snapshot.game;
    for (const message of [
      { type: "SUBMIT_CARDS", payload: { cardIds: 1, blankAnswers: {} } },
      { type: "DISCARD_CARDS", payload: { cardIds: [{}] } },
      { type: "UPDATE_PROFILE", payload: null },
      { type: "REACT", payload: { targetPlayerId: "host", reaction: "other" } },
      { type: "CHOOSE_WINNER" },
      { type: "UNLOCK_CARDS", payload: [] },
      { type: "STOP_GAME" },
      { type: "PAUSE_TIMER" },
      { type: "SET_SCORE" },
      { type: "constructor" },
      { type: "unknown", playerId: "host" },
    ])
      client.receive(message);
    expect(server.snapshot.game).toEqual(before);
    expect(server.snapshot.phase).toBe("answering");
    expect(server.snapshot.pausedTimeRemainingMs).toBeUndefined();
  });

  it("stops serving a client after leave, kick, or server shutdown", () => {
    const server = createServer();
    const left = connect(server);
    left.join();
    left.receive(commands.leave.create());
    const kicked = connect(server);
    kicked.join("another");
    server.admin.kickPlayer(kicked.id());
    expect(kicked.close).toHaveBeenCalledOnce();
    const active = connect(server);
    active.join("last");
    server.destroy();
    expect(active.close).toHaveBeenCalledOnce();
    for (const client of [left, kicked, active]) {
      client.events.length = 0;
      client.join();
      client.receive(commands.requestSnapshot.create());
      expect(client.events).toEqual([]);
    }
  });
});

it("runs an extension only where the host registered it, with the same membership checks", () => {
  const run = vi.fn();
  class TestCommand extends PlayerCommand<string> {
    readonly type = "test:example";
    protected validate(value: unknown): value is string {
      return typeof value === "string";
    }
    protected run(_context: CommandContext, player: Player, text: string) {
      run(player.id, text);
    }
  }
  const registry = createCommandRegistry().register(new TestCommand());
  expect(() => registry.register(new TestCommand())).toThrow(/Duplicate/);
  const enabled = createServer({ commands: registry });
  const plain = createServer();
  const message = new TestCommand().create("hello");
  const first = connect(enabled);
  const second = connect(plain);
  first.receive(message);
  first.join();
  second.join();
  second.receive(message);
  first.receive({ ...message, payload: 42 });
  expect(run).not.toHaveBeenCalled();
  first.receive(message);
  enabled.executeLocal(message);
  expect(run.mock.calls).toEqual([
    [first.id(), "hello"],
    ["host", "hello"],
  ]);
});
