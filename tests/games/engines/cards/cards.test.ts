import { expect, it } from "vitest";
import { Deck } from "../../../../src/games/engines/cards/Deck";
import { Hand } from "../../../../src/games/engines/cards/Hand";

it("resolves ordered plays and discards atomically", () => {
  const a = { id: "a" },
    b = { id: "b" };
  const cards = [a, b];
  const hand = new Hand(cards);
  const deck = new Deck<typeof a>([]);
  expect(hand.select(["b", "a"])).toEqual([b, a]);
  expect(hand.discard(["a", "missing"], deck)).toBe(false);
  expect(hand.discard(["a", "a"], deck)).toBe(false);
  expect(cards).toEqual([a, b]);
  expect(deck.draw()).toBeUndefined();
  expect(hand.discard(["a"], deck)).toBe(true);
  expect(cards).toEqual([b]);
  expect(deck.draw()).toEqual(a);
});
it("exhausts the draw pile before recycling only eligible cards", () => {
  const deck = new Deck(
    [{ id: "first" }],
    [{ id: "old" }, { id: "next" }],
    (card) => card.id !== "old",
  );
  const cards: { id: string }[] = [];
  new Hand(cards).refill(deck, 5);
  expect(cards.map((card) => card.id)).toEqual(["first", "next"]);
  expect(deck.draw()).toBeUndefined();
});
