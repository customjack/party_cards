import type { RoomState } from "../../state";
import type { GameSettings } from "./config/settings";
export type {
  GameSettings,
  RoundSettings,
  WinCondition,
  JudgeStrategy,
  RevealStyle,
} from "./config/settings";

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
export type BlackCard = {
  id: string;
  text: string;
  pick: number;
  imageId?: string;
  imageAlt?: string;
};
export type WhiteCard = {
  id: string;
  text: string;
  blank?: boolean;
  imageId?: string;
  imageAlt?: string;
};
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
export type ScoreHistoryPoint = {
  turn: number;
  cycleIndex: number;
  roundIndex: number;
  roundStartTurn: number;
  scores: Record<string, number>;
  names: Record<string, string>;
};
export type GameRuntime = {
  scoreHistory: ScoreHistoryPoint[];
  cycleIndex: number;
  allowedWhiteCardIds: string[];
  roundIndex: number;
  handIndex: number;
  totalHandIndex: number;
  judgeId: string;
  blackCard: BlackCard;
  hands: Record<string, WhiteCard[]>;
  submissions: Record<string, WhiteCard[]>;
  lockedPlayerIds: string[];
  discardsThisTurn: Record<string, number>;
  discardsThisStage: Record<string, number>;
  revealOrder: string[];
  winnerId?: string;
  scores: Record<string, number>;
  reactions: Record<string, Reaction[]>;
  reactionTotals: Record<string, Partial<Record<ReactionId, number>>>;
  whiteDeck: WhiteCard[];
  blackDeck: BlackCard[];
  whiteDiscard: WhiteCard[];
  blackDiscard: BlackCard[];
};
export type PartyPhase =
  | "answering"
  | "reveal"
  | "judging"
  | "results"
  | "scoreboard";
export type LobbySnapshot = RoomState<GameSettings, GameRuntime, PartyPhase> & {
  selectedPackIds: string[];
};
