export type Card = {
  id: string;
  text: string;
  imageId?: string;
  imageAlt?: string;
};
export type BlackCard = Card & { pick: number };
export type WhiteCard = Card & { blank?: boolean };
export type CardPack = {
  schemaVersion: 1;
  id: string;
  name: string;
  description: string;
  author: string;
  tags: string[];
  images?: Record<string, string>;
  blackCards: BlackCard[];
  whiteCards: WhiteCard[];
  createdAt: string;
  updatedAt: string;
};

export type Submission = { playerId: string; cards: WhiteCard[] };
export type CardState = {
  allowedWhiteCardIds: string[];
  blackCard: BlackCard;
  hands: Record<string, WhiteCard[]>;
  whiteDeck: WhiteCard[];
  blackDeck: BlackCard[];
  whiteDiscard: WhiteCard[];
  blackDiscard: BlackCard[];
};
