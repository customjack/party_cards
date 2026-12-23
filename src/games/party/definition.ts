import { PartyCardRules } from "../../engines/cards/party/rules/PartyCardRules";
import { type GameDefinition } from "../GameDefinition";
import { partyConfig } from "./config/partyConfig";
import { partyCommands } from "./commands/partyCommands";
import { PartyCardGameEngine } from "../../engines/cards/party/PartyCardGameEngine";
import type { LobbySnapshot, CardPack } from "../../engines/cards/party/types";

export interface PartyGame extends GameDefinition<LobbySnapshot, CardPack> {
  createRules(): PartyCardRules;
}
export function createPartyGame(
  config: PartyGame["config"],
  createRules = () => new PartyCardRules(),
): PartyGame {
  return {
    config,
    createRules,
    commands: Object.values(partyCommands),
    createEngine(lobby, packs, broadcast) {
      return new PartyCardGameEngine(
        { ...lobby, selectedPackIds: packs.map((pack) => pack.id) },
        packs,
        broadcast,
        (state, activePacks) =>
          !config
            .validate(
              state.settings,
              state.players.filter((player) => !player.spectator).length,
              activePacks,
            )
            .some((issue) => issue.level === "error"),
        createRules(),
      );
    },
  };
}
export const partyGame = createPartyGame(partyConfig);
