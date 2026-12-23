// The backing arrays are plain data so a game can snapshot and restore them.
export class Deck<T> {
  private readonly pile: T[];
  private readonly discarded: T[];
  private readonly canRecycle: (card: T) => boolean;

  constructor(
    pile: T[],
    discarded: T[] = [],
    canRecycle: (card: T) => boolean = () => true,
  ) {
    this.pile = pile;
    this.discarded = discarded;
    this.canRecycle = canRecycle;
  }

  draw(): T | undefined {
    if (!this.pile.length && this.discarded.length) {
      const recycled = Deck.shuffled(this.discarded.filter(this.canRecycle));
      this.discarded.length = 0;
      for (const card of recycled) this.pile.push(card);
    }
    return this.pile.pop();
  }

  discard(cards: readonly T[]) {
    for (const card of cards) this.discarded.push(card);
  }

  static shuffled<C>(items: readonly C[]) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }
}
