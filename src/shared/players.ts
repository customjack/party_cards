export const AVATARS = [
  "✦",
  "★",
  "●",
  "◆",
  "■",
  "▲",
  "♥",
  "☀",
  "☾",
  "☁",
  "♬",
  "♠",
  "♣",
  "♦",
  "✿",
  "☂",
  "☃",
  "◎",
  "◉",
  "⬢",
  "✈",
  "☯",
  "∞",
  "π",
  "λ",
  "?",
  "!",
] as const;
export type Avatar = string;
export const NAME_MAX_LENGTH = 20;
export type Player = {
  id: string;
  name: string;
  avatar: Avatar;
  avatarColor: string;
  connected: boolean;
  spectator: boolean;
  isHost: boolean;
  waitingForNextHand?: boolean;
};
export type ProfilePayload = {
  name: string;
  avatar: Avatar;
  avatarColor: string;
  spectator: boolean;
};
