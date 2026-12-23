import type { GameConfig } from "../../GameConfig";
import type {
  CardPack,
  GameSettings,
} from "../../../engines/cards/party/types";
import { createGameSettings, defaultGameTemplate } from "./defaults";
import { normalizeSettings } from "./normalize";
import { SettingsValidator } from "./validation";

export function createPartyConfig(
  defaults: GameSettings & { gameId: string },
  storageKey: string,
): GameConfig<GameSettings, CardPack> {
  if (!defaults.rounds.length)
    throw new Error("A party game needs a default stage.");
  return {
    id: defaults.gameId,
    storageKey,
    defaults,
    create: (name) => createGameSettings(defaults, name),
    normalize: (value) => normalizeSettings(value, defaults),
    validate: (settings, players, packs) =>
      SettingsValidator.validateGame(settings, players, packs),
  };
}
export const partyConfig = createPartyConfig(
  defaultGameTemplate,
  "party-cards-settings-v1",
);
