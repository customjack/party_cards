import type { EngineConfig } from "../../../EngineConfig";
import type { CardPack, GameSettings } from "../types";
import { createGameSettings, defaultGameTemplate } from "./defaults";
import { normalizeSettings } from "./normalize";
import { SettingsValidator } from "./validation";

export const partyConfig: EngineConfig<GameSettings, CardPack> = {
  id: defaultGameTemplate.engineId!,
  storageKey: "party-cards-settings-v1",
  defaults: defaultGameTemplate,
  create: createGameSettings,
  normalize: normalizeSettings,
  validate: (settings, players, packs) =>
    SettingsValidator.validateGame(settings, players, packs),
};
