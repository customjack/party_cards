import defaultSettingsResource from "./default-settings.json";
import type {
  GameSettings,
  RoundSettings,
} from "../../../engines/cards/party/config/settings";
const clone = <T>(value: T): T => structuredClone(value);
export const defaultGameTemplate = clone(
  defaultSettingsResource,
) as GameSettings & { gameId: string };
export const createRound = (
  template: RoundSettings,
  name = "Card rounds",
): RoundSettings => ({
  ...clone(template),
  id: crypto.randomUUID(),
  name,
});
export const createGameSettings = (
  template: GameSettings,
  name = "Custom game",
): GameSettings => ({
  ...clone(template),
  id: crypto.randomUUID(),
  name,
  rounds: template.rounds.map((round) => ({
    ...clone(round),
    id: crypto.randomUUID(),
  })),
});
