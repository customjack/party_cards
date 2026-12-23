export const REACTIONS = [
  { id: "brilliant", label: "Brilliant" },
  { id: "great-move", label: "Great Move" },
  { id: "best-move", label: "Best Move" },
  { id: "excellent", label: "Excellent" },
  { id: "good", label: "Good" },
  { id: "book", label: "Book" },
  { id: "inaccuracy", label: "Inaccuracy" },
  { id: "mistake", label: "Mistake" },
  { id: "miss", label: "Miss" },
  { id: "blunder", label: "Blunder" },
] as const;
export type ReactionId = (typeof REACTIONS)[number]["id"];
export type Reaction = { targetPlayerId: string; reaction: ReactionId };
export type ReactionLimit = number | "unlimited";
export type ReactionState = {
  reactions: Record<string, Reaction[]>;
  reactionTotals: Record<string, Partial<Record<ReactionId, number>>>;
};
