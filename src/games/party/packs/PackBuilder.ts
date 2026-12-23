import type { BlackCard, CardPack, WhiteCard } from "../engine/types";
import { cardsToPick } from "../engine/rules/cardRules";

export type Deck = "blackCards" | "whiteCards";
export type PackCard = BlackCard | WhiteCard;

export function emptyPack(): CardPack {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    id: crypto.randomUUID(),
    name: "New card pack",
    description: "",
    author: "",
    tags: [],
    blackCards: [],
    whiteCards: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function pastedCards(deck: Deck, text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const limit = deck === "blackCards" ? 300 : 180;
  const tooLong = lines.findIndex((line) => line.length > limit);
  if (tooLong !== -1)
    throw new Error(`Card ${tooLong + 1} exceeds ${limit} characters.`);
  return lines.map((text) => ({
    id: crypto.randomUUID(),
    text,
    ...(deck === "blackCards" ? { pick: cardsToPick(text) } : {}),
  }));
}

// A transfer builds a new draft. Card IDs are local to a pack, and image
// references from unrelated imports can use the same key for different bytes.
export class PackBuilder {
  private readonly draft: CardPack;
  private readonly imageIds = new Map<string, string>();
  private readonly images: Record<string, string>;
  constructor(target: CardPack) {
    this.images = { ...target.images };
    for (const [id, data] of Object.entries(this.images))
      this.imageIds.set(data, id);
    this.draft = {
      ...target,
      blackCards: [...target.blackCards],
      whiteCards: [...target.whiteCards],
      images: this.images,
    };
  }

  private copy<T extends PackCard>(card: T, source: CardPack): T {
    const copy = { ...card, id: crypto.randomUUID() };
    if (card.imageId) {
      const data = source.images?.[card.imageId];
      if (!data) throw new Error("Missing image in source pack.");
      const id = this.imageIds.get(data) ?? crypto.randomUUID();
      this.imageIds.set(data, id);
      this.images[id] = data;
      copy.imageId = id;
    }
    return copy;
  }

  append(source: CardPack, deck: Deck, selected?: ReadonlySet<number>) {
    if (deck === "blackCards")
      source.blackCards.forEach((card, index) => {
        if (!selected || selected.has(index))
          this.draft.blackCards.push(this.copy(card, source));
      });
    else
      source.whiteCards.forEach((card, index) => {
        if (!selected || selected.has(index))
          this.draft.whiteCards.push(this.copy(card, source));
      });
    return this;
  }

  build(): CardPack {
    return { ...this.draft, updatedAt: new Date().toISOString() };
  }

  static duplicate(source: CardPack) {
    const target = {
      ...emptyPack(),
      name: source.name.slice(0, 55) + " copy",
      tags: [...source.tags],
      description: source.description,
      author: source.author,
    };
    return new PackBuilder(target)
      .append(source, "blackCards")
      .append(source, "whiteCards")
      .build();
  }
}
