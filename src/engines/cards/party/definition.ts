import { EngineRegistry, type EngineDefinition } from "../../EngineRegistry";
import { partyConfig } from "./config/partyConfig";
import { partyCommands } from "./commands/partyCommands";
import { PartyCardGameEngine } from "./PartyCardGameEngine";
import type { LobbySnapshot, CardPack } from "./types";

export const partyGame: EngineDefinition<LobbySnapshot, CardPack> = {
  config: partyConfig,
  commands: Object.values(partyCommands),
  create(lobby, packs, broadcast) {
    return new PartyCardGameEngine(
      { ...lobby, selectedPackIds: packs.map((pack) => pack.id) },
      packs,
      broadcast,
      this.config,
    );
  },
};

export const cardEngines = new EngineRegistry<
  LobbySnapshot,
  CardPack
>().register(partyGame);

export function engineFor(settings: LobbySnapshot["settings"]) {
  return cardEngines.get(settings.engineId ?? partyConfig.id);
}
