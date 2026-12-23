import type { GameConfig } from "../../GameConfig";
import type {
  CardPack,
  GameSettings,
} from "../../../engines/cards/party/types";
import { createGameSettings, defaultGameTemplate } from "./defaults";
import { normalizeSettings } from "./normalize";
import { SettingsValidator } from "./validation";

export const partyConfig: GameConfig<GameSettings, CardPack> = {
  id: defaultGameTemplate.gameId,
  storageKey: "party-cards-settings-v1",
  defaults: defaultGameTemplate,
  create: createGameSettings,
  normalize: normalizeSettings,
  validate: (settings, players, packs) =>
    SettingsValidator.validateGame(settings, players, packs),
};
