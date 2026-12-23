import type { ComponentType } from "react";
import { Users, Trophy, Layers, type LucideIcon } from "lucide-react";
import type { CardPack, GameSettings, RoundSettings } from "../../engine/types";
import { Access } from "./room/Access";
import { Scoring } from "./room/Scoring";
import { RoomPacks } from "./room/RoomPacks";
import { Cards } from "./stage/Cards";
import { Judging } from "./stage/Judging";
import { Timing } from "./stage/Timing";
import { Reactions } from "./stage/Reactions";
import { StagePacks } from "./stage/StagePacks";

export type Setter<T> = <K extends keyof T>(key: K, value: T[K]) => void;
export type PackAccess = {
  packs: CardPack[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
};
export type RoomFields = {
  settings: GameSettings;
  set: Setter<GameSettings>;
  roomPacks?: PackAccess;
};
export type StageFields = {
  round: RoundSettings;
  set: Setter<RoundSettings>;
  onChange: (value: RoundSettings) => void;
  packs: CardPack[];
};

interface Section<Props> {
  id: string;
  label: string;
  Panel: ComponentType<Props>;
}
export type RoomSection = Section<RoomFields> & {
  icon: LucideIcon;
  requiresRoomPacks?: boolean;
};
export type StageSection = Section<StageFields>;
export type RuleSections = {
  room: readonly RoomSection[];
  stage: readonly StageSection[];
};

export const defaultRuleSections: RuleSections = {
  room: [
    { id: "access", label: "Players & access", icon: Users, Panel: Access },
    { id: "scoring", label: "Win & scoreboard", icon: Trophy, Panel: Scoring },
    {
      id: "packs",
      label: "Room packs",
      icon: Layers,
      Panel: RoomPacks,
      requiresRoomPacks: true,
    },
  ],
  stage: [
    { id: "cards", label: "Cards", Panel: Cards },
    { id: "judging", label: "Judging", Panel: Judging },
    { id: "timing", label: "Timing", Panel: Timing },
    { id: "reactions", label: "Reactions", Panel: Reactions },
    { id: "packs", label: "Packs", Panel: StagePacks },
  ],
};
