import { describe, expect, it } from "vitest";
import { starterPack } from "../../../../../src/games/party/packs/builtIns";
import { defaultGameTemplate } from "../../../../../src/games/party/config/defaults";
import { PartyCardRules } from "../../../../../src/games/engines/cards/party/rules/PartyCardRules";
import type { Player } from "../../../../../src/shared/players";
import type { GameSettings } from "../../../../../src/games/engines/cards/party/types";
import {
  createWinRule,
  selectWinCondition,
  isGameComplete,
  nextStageIndex,
} from "../../../../../src/games/engines/cards/party/rules/win/winCondition";
const rules = new PartyCardRules();

const players: Player[] = ["one", "two", "three"].map((id) => ({
  id,
  name: id,
  avatar: "✦",
  avatarColor: "#ffc83d",
  connected: true,
  spectator: false,
  isHost: id === "one",
}));

const setup = () => {
  const settings = structuredClone(defaultGameTemplate);
  const game = rules.stages.create(settings.rounds[0], players, [starterPack]);
  return { settings, game };
};

describe("game win conditions", () => {
  it("finishes after the configured stage sequence when selected", () => {
    const { settings, game } = setup();
    settings.winCondition = { type: "all-stages" };
    expect(isGameComplete(settings, game)).toBe(false);
    game.handIndex = settings.rounds[0].hands - 1;
    expect(isGameComplete(settings, game)).toBe(true);
  });

  it("finishes at a global round count", () => {
    const { settings, game } = setup();
    settings.winCondition = { type: "round-count", target: 3 };
    game.totalHandIndex = 1;
    expect(isGameComplete(settings, game)).toBe(false);
    game.totalHandIndex = 2;
    expect(isGameComplete(settings, game)).toBe(true);
  });

  it("finishes when any player reaches the score target", () => {
    const { settings, game } = setup();
    settings.winCondition = { type: "score-target", target: 5 };
    game.scores.two = 4;
    expect(isGameComplete(settings, game)).toBe(false);
    game.scores.two = 5;
    expect(isGameComplete(settings, game)).toBe(true);
  });

  it("cycles the stage sequence for open-ended targets", () => {
    const settings: GameSettings = {
      ...structuredClone(defaultGameTemplate),
      rounds: [
        defaultGameTemplate.rounds[0],
        { ...defaultGameTemplate.rounds[0], id: "second" },
      ],
    };
    expect(nextStageIndex(settings, 0)).toBe(1);
    expect(nextStageIndex(settings, 1)).toBe(0);
  });
});

it("uses each configured rule for both lobby and in-game labels", () => {
  const { settings } = setup();
  settings.winCondition = { type: "round-count", target: 8 };
  expect(createWinRule(settings)).toMatchObject({
    summary: "8 rounds",
    description: "Highest score after 8 hands",
  });
  settings.winCondition = { type: "score-target", target: 10 };
  expect(createWinRule(settings)).toMatchObject({
    summary: "10 points",
    description: "First to 10 points",
  });
  settings.winCondition = { type: "all-stages" };
  expect(createWinRule(settings)).toMatchObject({
    summary: "All stages",
    description: "Highest score after all stages",
  });
});

it("uses the registered defaults for newly selected win conditions", () => {
  const { settings } = setup();
  const rounds = [
    { ...settings.rounds[0], hands: 3 },
    { ...settings.rounds[0], hands: 4 },
  ];
  expect(selectWinCondition("round-count", rounds)).toEqual({
    type: "round-count",
    target: 7,
  });
  expect(selectWinCondition("score-target", rounds)).toEqual({
    type: "score-target",
    target: 10,
  });
  expect(selectWinCondition("all-stages", rounds)).toEqual({
    type: "all-stages",
  });
});
