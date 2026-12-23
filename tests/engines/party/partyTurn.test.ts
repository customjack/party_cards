import { it, expect } from "vitest";
import { PartyTurn } from "../../../src/engines/cards/party/snapshots/PartyTurn";
import { PartyCardRules } from "../../../src/engines/cards/party/rules/PartyCardRules";
import { PartyVisibility } from "../../../src/engines/cards/party/snapshots/PartyVisibility";
import { defaultGameTemplate } from "../../../src/engines/cards/party/config/defaults";
import { starterPack } from "../../../src/engines/cards/party/packs/builtIns";
import type { LobbySnapshot } from "../../../src/engines/cards/party/types";

function setup() {
  const settings = structuredClone(defaultGameTemplate);
  const round = settings.rounds[0];
  round.allowJudgeToSubmit = false;
  const players = ["judge", "player", "watcher"].map((id) => ({
    id,
    name: id,
    avatar: "X",
    avatarColor: "#fff",
    isHost: id === "judge",
    spectator: id === "watcher",
    connected: true,
  }));
  const rules = new PartyCardRules();
  const game = rules.stages.create(round, players, [starterPack]);
  const state: LobbySnapshot = {
    settings,
    players,
    game,
    roomCode: "TEST",
    serverTime: 0,
    phase: "answering",
    selectedPackIds: [],
  };
  const turn = (id: string) =>
    new PartyTurn(new PartyVisibility(state).snapshotFor(id), id, rules);
  return { state, game, turn, rules, players };
}

it("projects eligibility without revealing private hands", () => {
  const { turn, game } = setup();
  expect(turn("judge").canAnswer).toBe(false);
  expect(turn("watcher").canAnswer).toBe(false);
  expect(turn("missing").canAnswer).toBe(false);
  const player = turn("player");
  expect(player.canAnswer).toBe(true);
  expect(player.game.hands.judge).toEqual([]);
  expect(game.hands.judge.length).toBeGreaterThan(0);
  expect(player.answeringPlayers.map((p) => p.id)).toEqual(["player"]);
});

it("agrees with the host on reaction timing, spectators and per-target limits", () => {
  const { turn, game, state, rules, players } = setup();
  game.submissions.player = [game.hands.player[0]];
  const attempt = () =>
    rules.reactions.react(state, players[2], {
      targetPlayerId: "player",
      reaction: "good",
    });
  expect(turn("watcher").canReact("player")).toBe(false);
  expect(attempt()).toBe(false);
  state.phase = "judging";
  state.settings.allowSpectatorReactions = false;
  expect(turn("watcher").canReact("player")).toBe(false);
  expect(attempt()).toBe(false);
  state.settings.allowSpectatorReactions = true;
  expect(turn("player").canReact("player")).toBe(false);
  expect(turn("watcher").canReact("player")).toBe(true);
  expect(attempt()).toBe(true);
  expect(turn("watcher").canReact("player")).toBe(false);
  expect(attempt()).toBe(false);
  expect(turn("judge").reactionCounts("player")).toMatchObject([
    { id: "good", count: 1 },
  ]);
});

it("reveals submitted images and cards together and keeps the host state isolated", () => {
  const { state, game } = setup();
  const visibility = new PartyVisibility(state);
  game.submissions.player = [
    { id: "private", text: "answer", imageId: "photo" },
  ];
  const hasPhoto = () =>
    visibility.visibleCards("watcher").some((card) => card.imageId === "photo");
  expect(hasPhoto()).toBe(false);
  expect(visibility.snapshotFor("watcher").game?.submissions).toEqual({});
  expect(
    visibility.snapshotFor("player").game?.submissions.player,
  ).toHaveLength(1);
  state.phase = "reveal";
  expect(hasPhoto()).toBe(true);
  const projected = visibility.snapshotFor("watcher").game!;
  expect(projected.submissions.player[0].imageId).toBe("photo");
  projected.submissions.player[0].text = "edited";
  expect(game.submissions.player[0].text).toBe("answer");
  expect(projected.whiteDeck).toEqual([]);
  expect(game.whiteDeck.length).toBeGreaterThan(0);
});
