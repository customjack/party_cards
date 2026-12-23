import defaultSettingsResource from "./default-settings.json";
import type {
  GameSettings,
  RoundSettings,
} from "../../../engines/cards/party/config/settings";
const clone = <T>(value: T): T => structuredClone(value);
export const defaultGameTemplate = clone(
  defaultSettingsResource,
) as GameSettings & { gameId: string };
export const createRound = (name = "Card rounds"): RoundSettings => ({
  ...clone(defaultGameTemplate.rounds[0]),
  id: crypto.randomUUID(),
  name,
});
export const createGameSettings = (name = "Custom game"): GameSettings => ({
  ...clone(defaultGameTemplate),
  id: crypto.randomUUID(),
  name,
  rounds: defaultGameTemplate.rounds.map((round) => ({
    ...clone(round),
    id: crypto.randomUUID(),
  })),
});
