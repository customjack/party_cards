import { validImageData } from "../../../images";
import { getBuiltInPack } from "../../../../engines/cards/party/packs/builtIns";
import { cardsToPick } from "../../../../engines/cards/party/rules/cardRules";
import {
  type BlackCard,
  type CardPack,
  type WhiteCard,
} from "../../../../engines/cards/party/types";
import { text } from "../../../../shared/text";

export const normalizeBlack = (value: Partial<BlackCard>): BlackCard => {
  const prompt = text(value.text, 300);
  return {
    id: text(value.id, 100) || crypto.randomUUID(),
    text: prompt,
    pick: value.imageId
      ? Math.max(
          1,
          Math.min(10, Math.floor(Number(value.pick)) || cardsToPick(prompt)),
        )
      : cardsToPick(prompt),
    ...(value.imageId
      ? {
          imageId: text(value.imageId, 200),
          imageAlt: text(value.imageAlt, 300),
        }
      : {}),
  };
};

export const normalizeWhite = (
  value: Partial<WhiteCard> | string,
): WhiteCard => ({
  id:
    typeof value === "string"
      ? crypto.randomUUID()
      : text(value.id, 100) || crypto.randomUUID(),
  text: text(typeof value === "string" ? value : value.text, 180),
  blank: typeof value === "string" ? false : Boolean(value.blank),
  ...(typeof value !== "string" && value.imageId && !value.blank
    ? { imageId: text(value.imageId, 200), imageAlt: text(value.imageAlt, 300) }
    : {}),
});

export const normalizePack = (value: Partial<CardPack>): CardPack => {
  const builtIn = value.id ? getBuiltInPack(value.id) : undefined;
  if (builtIn) return builtIn;
  const now = new Date().toISOString();
  const images: Record<string, string> = {};
  const canonical = new Map<string, string>();
  const normalizeImage = <T extends BlackCard | WhiteCard>(card: T): T => {
    if (!card.imageId) return card;
    const data = value.images?.[card.imageId];
    if (!validImageData(data))
      throw new Error(
        `Missing or unsupported image for card: ${card.text || card.id}`,
      );
    const id = canonical.get(data) ?? card.imageId;
    canonical.set(data, id);
    Object.defineProperty(images, id, {
      value: data,
      enumerable: true,
      configurable: true,
    });
    return { ...card, imageId: id };
  };
  const blackCards = Array.isArray(value.blackCards)
    ? value.blackCards
        .map(normalizeBlack)
        .map(normalizeImage)
        .filter((card) => card.text || card.imageId)
    : [];
  const whiteCards = Array.isArray(value.whiteCards)
    ? value.whiteCards
        .map(normalizeWhite)
        .map(normalizeImage)
        .filter((card) => card.blank || card.text || card.imageId)
    : [];
  return {
    schemaVersion: 1,
    id: text(value.id, 100) || crypto.randomUUID(),
    name: text(value.name, 60) || "Untitled pack",
    description: text(value.description, 240),
    author: text(value.author, 40),
    tags: Array.isArray(value.tags)
      ? value.tags
          .map((tag) => text(tag, 30))
          .filter(Boolean)
          .slice(0, 12)
      : [],
    blackCards,
    whiteCards,
    ...(Object.keys(images).length ? { images } : {}),
    createdAt: value.createdAt || now,
    updatedAt: now,
  };
};
