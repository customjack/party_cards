import { describe, expect, it } from "vitest";
import { starterPack } from "../../../../../src/games/party/packs/builtIns";
import { defaultGameTemplate } from "../../../../../src/games/party/config/defaults";
import { PartyCardRules } from "../../../../../src/games/engines/cards/party/rules/PartyCardRules";
import type { Player } from "../../../../../src/shared/players";
import type { CardPack } from "../../../../../src/games/engines/cards/party/types";
import { cardsToPick } from "../../../../../src/games/engines/cards/party/rules/cardRules";
const rules = new PartyCardRules();

const players = (count: number): Player[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `p${index}`,
    name: `Player ${index}`,
    avatar: "✦",
    avatarColor: "#ffc83d",
    connected: true,
    spectator: false,
    isHost: index === 0,
  }));

describe("PartyCardRules", () => {
  it("infers the number of cards from separate prompt blanks", () => {
    expect(cardsToPick("Why ____?")).toBe(1);
    expect(cardsToPick("____, then ____, then ____.")).toBe(3);
    expect(cardsToPick("A question without a printed blank?")).toBe(1);
    expect(
      starterPack.blackCards.every(
        (card) => card.pick === cardsToPick(card.text),
      ),
    ).toBe(true);
  });
  it("loads original defaults from export-compatible resources", () => {
    expect(defaultGameTemplate.schemaVersion).toBe(1);
    expect(defaultGameTemplate.showScoreboardAfterEachHand).toBe(true);
    expect(defaultGameTemplate.rounds[0].maxReactionsPerPlayer).toBe(
      "unlimited",
    );
    expect(defaultGameTemplate.rounds[0].maxReactionsPerTarget).toBe(1);
    expect(defaultGameTemplate.lateJoin).toBe(true);
    expect(defaultGameTemplate.rounds).toHaveLength(1);
    expect(defaultGameTemplate.winCondition).toEqual({
      type: "score-target",
      target: 7,
    });
    expect(defaultGameTemplate.rounds[0].hands).toBeGreaterThan(
      defaultGameTemplate.maxPlayers * 6,
    );
    expect(
      Object.values(defaultGameTemplate.rounds[0].reactionPoints).every(
        (points) => points === 0,
      ),
    ).toBe(true);
    expect(starterPack.blackCards.length).toBeGreaterThanOrEqual(20);
    expect(starterPack.whiteCards.length).toBeGreaterThanOrEqual(50);
  });

  it("carries reaction tallies into the next stage", () => {
    const first = rules.stages.create(
      defaultGameTemplate.rounds[0],
      players(3),
      [starterPack],
    );
    first.reactionTotals.p1 = { brilliant: 2, blunder: 1 };
    const next = rules.stages.create(
      defaultGameTemplate.rounds[0],
      players(3),
      [starterPack],
      { previous: first, roundIndex: 1 },
    );
    expect(next.reactionTotals.p1).toEqual({ brilliant: 2, blunder: 1 });
  });

  it("locks one reaction per player and optionally scores it", () => {
    const roster = players(3);
    const game = rules.stages.create(
      { ...defaultGameTemplate.rounds[0], allowBlankCards: false },
      roster,
      [starterPack],
    );
    game.blackCard = { id: "single", text: "____", pick: 1 };
    const targets = roster.filter((player) => player.id !== game.judgeId);
    for (const target of targets)
      rules.submissions.submit(game, target.id, [game.hands[target.id][0].id]);
    const settings = structuredClone(defaultGameTemplate);
    settings.rounds[0].reactionPoints.brilliant = 3;
    const state = {
      settings,
      game,
      players: roster,
      phase: "judging" as const,
      roomCode: "TEST",
      serverTime: 0,
      selectedPackIds: [],
    };
    const react = (targetPlayerId: string, reaction: "brilliant" | "good") =>
      rules.reactions.react(state, roster[0], { targetPlayerId, reaction });
    expect(react(targets[0].id, "brilliant")).toBe(true);
    expect(game.reactionTotals[targets[0].id].brilliant).toBe(1);
    expect(game.scores[targets[0].id]).toBe(3);
    expect(react(targets[0].id, "good")).toBe(false);
    expect(react(targets[1].id, "good")).toBe(true);
    expect(rules.reactions.counts(game)(targets[0].id)).toEqual([
      { id: "brilliant", label: "Brilliant", count: 1 },
    ]);
  });

  it("deals a complete private hand to every player in a large lobby", () => {
    const round = { ...defaultGameTemplate.rounds[0], handSize: 10 },
      game = rules.stages.create(round, players(12), [starterPack]);
    expect(Object.values(game.hands)).toHaveLength(12);
    expect(Object.values(game.hands).every((hand) => hand.length === 10)).toBe(
      true,
    );
  });

  it("does not manufacture duplicate cards to fill a long stage", () => {
    const round = { ...defaultGameTemplate.rounds[0], hands: 100 },
      game = rules.stages.create(round, players(12), [starterPack]),
      whiteCards = [...game.whiteDeck, ...Object.values(game.hands).flat()],
      blackCards = [game.blackCard, ...game.blackDeck];
    expect(whiteCards).toHaveLength(starterPack.whiteCards.length);
    expect(new Set(whiteCards.map((card) => card.id)).size).toBe(
      whiteCards.length,
    );
    expect(blackCards).toHaveLength(starterPack.blackCards.length);
    expect(new Set(blackCards.map((card) => card.id)).size).toBe(
      blackCards.length,
    );
  });

  it("removes overlap between packs but preserves duplicates within a pack", () => {
    const pack = (
      id: string,
      blackCards: CardPack["blackCards"],
      whiteCards: CardPack["whiteCards"],
    ): CardPack => ({
      ...structuredClone(starterPack),
      id,
      name: id,
      blackCards,
      whiteCards,
    });
    const first = pack(
        "first",
        [{ id: "black-a", text: "A repeated prompt ____.", pick: 1 }],
        [
          { id: "white-a", text: "Repeated response" },
          { id: "white-a", text: "Repeated response" },
          { id: "white-c", text: "Only in the first pack" },
        ],
      ),
      second = pack(
        "second",
        [{ id: "black-b", text: "  A REPEATED prompt   ____. ", pick: 1 }],
        [
          { id: "white-d", text: " repeated RESPONSE " },
          { id: "white-e", text: "Only in the second pack" },
        ],
      ),
      game = rules.stages.create(
        { ...defaultGameTemplate.rounds[0], hands: 1, handSize: 2 },
        players(3),
        [first, second],
      ),
      whiteCards = [...game.whiteDeck, ...Object.values(game.hands).flat()];
    expect(
      whiteCards.filter(
        (card) => card.text.trim().toLowerCase() === "repeated response",
      ),
    ).toHaveLength(2);
    expect(whiteCards).toHaveLength(4);
    expect(new Set(whiteCards.map((card) => card.id)).size).toBe(4);
    expect([game.blackCard, ...game.blackDeck]).toHaveLength(1);
  });

  it("validates multi-card submissions against the player's hand", () => {
    const game = rules.stages.create(
      defaultGameTemplate.rounds[0],
      players(4),
      [starterPack],
    );
    game.blackCard = { id: "pick-two", text: "____ and ____", pick: 2 };
    const submitter = players(4).find((player) => player.id !== game.judgeId)!,
      cards = game.hands[submitter.id].slice(0, 2);
    expect(rules.submissions.submit(game, submitter.id, [cards[0].id])).toBe(
      false,
    );
    expect(
      rules.submissions.submit(
        game,
        submitter.id,
        cards.map((card) => card.id),
      ),
    ).toBe(true);
    expect(game.lockedPlayerIds).toContain(submitter.id);
  });

  it("requires and sanitizes text when a blank card is played", () => {
    const roster = players(3);
    const game = rules.stages.create(defaultGameTemplate.rounds[0], roster, [
      starterPack,
    ]);
    const submitter = roster.find((player) => player.id !== game.judgeId)!;
    const blank = { id: "blank", text: "", blank: true };
    game.blackCard = { id: "single", text: "Why ____?", pick: 1 };
    game.hands[submitter.id] = [blank];
    expect(rules.submissions.submit(game, submitter.id, [blank.id])).toBe(
      false,
    );
    expect(
      rules.submissions.submit(game, submitter.id, [blank.id], {
        [blank.id]: "  My custom response  ",
      }),
    ).toBe(true);
    expect(game.submissions[submitter.id][0].text).toBe("My custom response");
  });

  it("removes blank cards from the stage deck when disabled", () => {
    const round = {
      ...defaultGameTemplate.rounds[0],
      allowBlankCards: false,
      handSize: 20,
    };
    const game = rules.stages.create(round, players(3), [starterPack]);
    expect(
      [...game.whiteDeck, ...Object.values(game.hands).flat()].some(
        (card) => card.blank,
      ),
    ).toBe(false);
  });

  it("rotates judges and replenishes played cards", () => {
    const roster = players(4),
      round = defaultGameTemplate.rounds[0],
      game = rules.stages.create(round, roster, [starterPack]),
      firstJudge = game.judgeId,
      submitter = roster.find((player) => player.id !== firstJudge)!;
    const originalSize = game.hands[submitter.id].length;
    rules.submissions.submit(game, submitter.id, [
      game.hands[submitter.id][0].id,
    ]);
    rules.stages.prepareNextHand(game, round, roster);
    expect(game.judgeId).not.toBe(firstJudge);
    expect(game.hands[submitter.id]).toHaveLength(originalSize);
    expect(game.submissions).toEqual({});
  });

  it("deals in a late player at the next hand with a fresh score", () => {
    const originalPlayers = players(3),
      latePlayer = players(4)[3],
      round = defaultGameTemplate.rounds[0],
      game = rules.stages.create(round, originalPlayers, [starterPack]);
    rules.stages.prepareNextHand(game, round, [...originalPlayers, latePlayer]);
    expect(game.hands[latePlayer.id]).toHaveLength(round.handSize);
    expect(game.scores[latePlayer.id]).toBe(0);
    expect(game.reactionTotals[latePlayer.id]).toEqual({});
  });

  it("awards the configured score only to a valid submission", () => {
    const game = rules.stages.create(
        { ...defaultGameTemplate.rounds[0], allowBlankCards: false },
        players(3),
        [starterPack],
      ),
      winner = players(3).find((player) => player.id !== game.judgeId)!;
    expect(
      rules.submissions.submit(
        game,
        winner.id,
        game.hands[winner.id]
          .slice(0, game.blackCard.pick)
          .map((card) => card.id),
      ),
    ).toBe(true);
    expect(rules.submissions.chooseWinner(game, "missing", 2)).toBe(false);
    expect(rules.submissions.chooseWinner(game, winner.id, 2)).toBe(true);
    expect(game.scores[winner.id]).toBe(2);
  });
});

describe("discards", () => {
  const setup = (perTurn = 1, perStage: number | "unlimited" = "unlimited") => {
    const roster = players(3);
    const round = {
      ...defaultGameTemplate.rounds[0],
      maxDiscardsPerTurn: perTurn,
      maxDiscardsPerStage: perStage,
    };
    const game = rules.stages.create(round, roster, [starterPack]);
    game.blackCard = { id: "prompt", text: "____", pick: 1 };
    return { roster, round, game };
  };

  it("defaults to one card per turn and unlimited per stage", () => {
    expect(defaultGameTemplate.rounds[0].maxDiscardsPerTurn).toBe(1);
    expect(defaultGameTemplate.rounds[0].maxDiscardsPerStage).toBe("unlimited");
  });

  it("enforces turn limits per player and refills discarded and played cards next hand", () => {
    const { roster, round, game } = setup();
    const card = game.hands.p1[0];
    expect(rules.discards.discard(game, round, "p1", [card.id])).toBe(true);
    expect(game.hands.p1).toHaveLength(round.handSize - 1);
    expect(game.whiteDiscard).toContainEqual(card);
    expect(
      rules.discards.discard(game, round, "p1", [game.hands.p1[0].id]),
    ).toBe(false);
    expect(
      rules.discards.discard(game, round, "p2", [game.hands.p2[0].id]),
    ).toBe(true);
    expect(rules.submissions.submit(game, "p1", [game.hands.p1[0].id])).toBe(
      true,
    );
    rules.stages.prepareNextHand(game, round, roster);
    expect(game.hands.p1).toHaveLength(round.handSize);
    expect(game.hands.p2).toHaveLength(round.handSize);
    expect(rules.discards.remaining(game, round, "p1")).toBe(1);
    expect(game.discardsThisStage.p1).toBe(1);
  });

  it("counts cards across requests and hands and resets the stage allowance", () => {
    const { roster, round, game } = setup(2, 3);
    expect(
      rules.discards.discard(
        game,
        round,
        "p1",
        game.hands.p1.slice(0, 2).map((c) => c.id),
      ),
    ).toBe(true);
    rules.stages.prepareNextHand(game, round, roster);
    expect(rules.discards.remaining(game, round, "p1")).toBe(1);
    expect(
      rules.discards.discard(
        game,
        round,
        "p1",
        game.hands.p1.slice(0, 2).map((c) => c.id),
      ),
    ).toBe(false);
    expect(
      rules.discards.discard(game, round, "p1", [game.hands.p1[0].id]),
    ).toBe(true);
    rules.stages.prepareNextHand(game, round, roster);
    expect(rules.discards.remaining(game, round, "p1")).toBe(0);
    const next = rules.stages.create(round, roster, [starterPack]);
    expect(rules.discards.remaining(next, round, "p1")).toBe(2);
  });

  it("rejects invalid, duplicate, foreign and locked cards without mutation", () => {
    const { round, game } = setup(5);
    const original = structuredClone(game);
    for (const ids of [
      [],
      ["missing"],
      [game.hands.p2[0].id],
      [game.hands.p1[0].id, game.hands.p1[0].id],
    ])
      expect(rules.discards.discard(game, round, "p1", ids)).toBe(false);
    expect(
      rules.discards.discard(game, round, "missing", [game.hands.p1[0].id]),
    ).toBe(false);
    expect(game).toEqual(original);
    rules.submissions.submit(game, "p1", [game.hands.p1[0].id]);
    expect(
      rules.discards.discard(game, round, "p1", [game.hands.p1[1].id]),
    ).toBe(false);
    rules.submissions.unlock(game, "p1");
    expect(
      rules.discards.discard(game, round, "p1", [game.hands.p1[1].id]),
    ).toBe(true);
  });

  it("keeps enough cards for multi-card prompts and allows zero to disable discards", () => {
    const { round, game } = setup(20);
    game.blackCard.pick = 2;
    const ids = game.hands.p1.map((c) => c.id);
    expect(rules.discards.discard(game, round, "p1", ids.slice(1))).toBe(false);
    expect(
      rules.discards.discard(game, { ...round, maxDiscardsPerTurn: 0 }, "p1", [
        ids[0],
      ]),
    ).toBe(false);
    expect(
      rules.discards.discard(game, { ...round, maxDiscardsPerStage: 0 }, "p1", [
        ids[0],
      ]),
    ).toBe(false);
    expect(rules.discards.discard(game, round, "p1", ids.slice(2))).toBe(true);
    expect(game.hands.p1).toHaveLength(2);
  });
});

describe("hands between stages", () => {
  const pack = (id: string): CardPack => ({
    ...structuredClone(starterPack),
    id,
    blackCards: [{ id: "prompt", text: "____", pick: 1 }],
    whiteCards: Array.from({ length: 40 }, (_, index) => ({
      id: `card-${index}`,
      text: `${id} response ${index}`,
    })),
  });
  const roster = players(3);
  const round = {
    ...defaultGameTemplate.rounds[0],
    handSize: 5,
    maxDiscardsPerTurn: 2,
  };
  const transition = (
    previous: ReturnType<typeof rules.stages.create>,
    nextRound = round,
    packs = [pack("next")],
  ) =>
    rules.stages.create(nextRound, roster, packs, { previous, roundIndex: 1 });

  it("keeps unplayed cards, replaces played/discarded cards from the new pool, and does not mutate the old state", () => {
    const previous = rules.stages.create(round, roster, [pack("old")]);
    const [played, discarded, ...retained] = previous.hands.p1;
    expect(rules.discards.discard(previous, round, "p1", [discarded.id])).toBe(
      true,
    );
    expect(rules.submissions.submit(previous, "p1", [played.id])).toBe(true);
    const original = structuredClone(previous);
    const next = transition(previous);
    expect(previous).toEqual(original);
    expect(next.hands.p1).toHaveLength(5);
    expect(next.hands.p1.slice(0, 3)).toEqual(retained);
    expect(
      next.hands.p1.slice(3).every((card) => card.id.startsWith("next:")),
    ).toBe(true);
    expect(
      next.hands.p1.some((card) => [played.id, discarded.id].includes(card.id)),
    ).toBe(false);
    expect(next.discardsThisStage).toEqual({});
  });

  it("deals a fresh hand when disabled and preserves excess cards when the next hand size shrinks", () => {
    const previous = rules.stages.create(round, roster, [pack("old")]);
    const fresh = transition(previous, {
      ...round,
      keepHandFromPreviousStage: false,
    });
    expect(
      Object.values(fresh.hands)
        .flat()
        .every((card) => card.id.startsWith("next:")),
    ).toBe(true);
    const smaller = transition(previous, { ...round, handSize: 2 });
    expect(smaller.hands.p1).toEqual(previous.hands.p1);
  });

  it("never duplicates retained cards in the new deck or recycles cards outside the new pool", () => {
    const previous = rules.stages.create(round, roster, [pack("old")]);
    const samePool = transition(previous, round, [pack("old")]);
    const cards = [
      ...samePool.whiteDeck,
      ...Object.values(samePool.hands).flat(),
    ];
    expect(new Set(cards.map((card) => card.id)).size).toBe(cards.length);
    const differentPool = transition(previous);
    const foreignCard = differentPool.hands.p1[0];
    expect(
      rules.discards.discard(differentPool, round, "p1", [foreignCard.id]),
    ).toBe(true);
    // Exhaust the new pool: its discard pile must not reintroduce the old pool.
    differentPool.whiteDeck = [];
    rules.stages.prepareNextHand(differentPool, round, roster);
    expect(
      differentPool.hands.p1.some((card) => card.id === foreignCard.id),
    ).toBe(false);
    expect(differentPool.hands.p1).toHaveLength(4);
  });
});

it("carries stage history across a cycle without sharing mutable data", () => {
  const round = defaultGameTemplate.rounds[0];
  const previous = rules.stages.create(round, players(3), [starterPack]);
  previous.totalHandIndex = 7;
  previous.cycleIndex = 2;
  previous.scores.p1 = 5;
  const next = rules.stages.create(round, players(3), [starterPack], {
    previous,
    roundIndex: 0,
  });
  expect(next).toMatchObject({
    cycleIndex: 3,
    totalHandIndex: 8,
    roundIndex: 0,
    handIndex: 0,
    scores: { p1: 5 },
  });
  next.scoreHistory[0].scores.p1 = 99;
  expect(previous.scoreHistory[0].scores.p1).toBe(0);
});
