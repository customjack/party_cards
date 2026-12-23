import { GameRegistry, type GameDefinition } from "../GameDefinition";
import { partyConfig } from "./config/partyConfig";
import { partyCommands } from "./commands/partyCommands";
import { PartyCardGameEngine } from "../../engines/cards/party/PartyCardGameEngine";
import type { LobbySnapshot, CardPack } from "../../engines/cards/party/types";

export const partyGame: GameDefinition<LobbySnapshot, CardPack> = {
  config: partyConfig,
  commands: Object.values(partyCommands),
  createEngine(lobby, packs, broadcast) {
    return new PartyCardGameEngine(
      { ...lobby, selectedPackIds: packs.map((pack) => pack.id) },
      packs,
      broadcast,
      (state, activePacks) =>
        !this.config
          .validate(
            state.settings,
            state.players.filter((player) => !player.spectator).length,
            activePacks,
          )
          .some((issue) => issue.level === "error"),
    );
  },
};

export const cardGames = new GameRegistry<LobbySnapshot, CardPack>().register(
  partyGame,
);

export function gameFor(settings: LobbySnapshot["settings"]) {
  return cardGames.get(settings.gameId ?? partyConfig.id);
}
