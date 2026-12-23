import type { Card, CardPack } from "../types";

export abstract class CardPool<C extends Card> {
  protected abstract cards(pack: CardPack): readonly C[];
  protected key(card: C) {
    return `${card.text.trim().replace(/\s+/g, " ").toLowerCase()}|${card.imageId ?? ""}`;
  }
  collect(packs: readonly CardPack[]): C[] {
    const seen = new Set<string>();
    return packs.flatMap((pack) => {
      // Preserve duplicates within one pack and original indices across pool changes.
      const cards = this.cards(pack)
        .map((card, index) => ({
          ...card,
          id: `${pack.id}:${card.id}:${index}`,
          ...(card.imageId ? { imageId: `${pack.id}:${card.imageId}` } : {}),
        }))
        .filter((card) => !seen.has(this.key(card)));
      cards.forEach((card) => seen.add(this.key(card)));
      return cards;
    });
  }
}
