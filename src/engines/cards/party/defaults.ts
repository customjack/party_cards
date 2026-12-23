import defaultPackResource from "../../../resources/default-pack.json";
import type { CardPack } from "./types";
import { cardsToPick } from "./rules/cardRules";

const clone = <T>(value: T): T => structuredClone(value);
const prepareBuiltInPack = (resource: unknown): CardPack => {
  const pack = clone(resource) as CardPack;
  return {
    ...pack,
    blackCards: (pack.blackCards ?? []).map((card) => ({
      ...card,
      pick: card.imageId
        ? Math.max(1, Math.min(10, Number(card.pick) || 1))
        : cardsToPick(card.text),
    })),
    whiteCards: pack.whiteCards ?? [],
  };
};

export const starterPack = prepareBuiltInPack(defaultPackResource);

const expansionModules = import.meta.glob(
  "../../../resources/default-expansions/*.cards.json",
  { eager: true, import: "default" },
) as Record<string, unknown>;

export const defaultExpansionPacks = Object.values(expansionModules)
  .map(prepareBuiltInPack)
  .sort((left, right) => left.name.localeCompare(right.name));

export const builtInPacks = [starterPack, ...defaultExpansionPacks];
const builtInPacksById = new Map(builtInPacks.map((pack) => [pack.id, pack]));

export const isBuiltInPack = (id: string) => builtInPacksById.has(id);
export const getBuiltInPack = (id: string) => {
  const pack = builtInPacksById.get(id);
  return pack ? clone(pack) : undefined;
};
export {
  defaultGameTemplate,
  createRound,
  createGameSettings,
} from "./config/defaults";
