import type { Deck } from "./Deck";

export class Hand<T extends { id: string }> {
  private readonly cards: T[];

  constructor(cards: T[]) {
    this.cards = cards;
  }

  get size() {
    return this.cards.length;
  }

  refill(deck: Deck<T>, size: number) {
    while (this.size < size) {
      const card = deck.draw();
      if (!card) break;
      this.cards.push(card);
    }
  }

  // Resolve in play order. A partial match must never remove cards.
  select(ids: readonly string[]): T[] | undefined {
    if (new Set(ids).size !== ids.length) return;
    const selected: T[] = [];
    for (const id of ids) {
      const card = this.cards.find((item) => item.id === id);
      if (!card) return;
      selected.push(card);
    }
    return selected;
  }

  discard(ids: readonly string[], deck: Deck<T>) {
    if (!this.select(ids)) return false;
    const removed = new Set(ids);
    deck.discard(this.cards.filter((card) => removed.has(card.id)));
    for (let i = this.cards.length - 1; i >= 0; i--)
      if (removed.has(this.cards[i].id)) this.cards.splice(i, 1);
    return true;
  }
}
