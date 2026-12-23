import { PartyCardRules } from "../../engines/cards/party/rules/PartyCardRules";
import { PartyTurn } from "../../engines/cards/party/snapshots/PartyTurn";
import type { ComponentType } from "react";
import { Registry } from "../../engines/Registry";
import { partyConfig } from "../../engines/cards/party/config/partyConfig";
import type {
  GameSettings,
  LobbySnapshot,
} from "../../engines/cards/party/types";
import type { GameScreenProps } from "../game/GameScreenProps";
import { AnsweringView } from "../game/views/AnsweringView";
import { JudgingView } from "../game/views/JudgingView";
import { GameResultsView } from "../game/views/GameResultsView";
import { SettingsForm } from "../settings/SettingsForm";

type PhaseView = {
  View: ComponentType<GameScreenProps>;
  className: string;
  advanceLabel: string;
  header: "game" | "topbar";
};

export interface CardPresentation {
  id: string;
  SettingsForm: typeof SettingsForm;
  turnFor(snapshot: LobbySnapshot, playerId: string): PartyTurn;
  minimumLobbyPlayers: number;
  phases: Record<Exclude<LobbySnapshot["phase"], "lobby">, PhaseView>;
}

const cards = {
  className: "game-page cards-game-page",
  header: "game",
} as const;
const rules = new PartyCardRules();
export const partyPresentation: CardPresentation = {
  id: partyConfig.id,
  turnFor: (snapshot, id) => new PartyTurn(snapshot, id, rules),
  SettingsForm,
  minimumLobbyPlayers: 3,
  phases: {
    answering: {
      ...cards,
      View: AnsweringView,
      advanceLabel: "Reveal answers now",
    },
    reveal: { ...cards, View: JudgingView, advanceLabel: "Start judging now" },
    judging: {
      ...cards,
      View: JudgingView,
      advanceLabel: "Pick a random winner",
    },
    results: {
      ...cards,
      View: JudgingView,
      advanceLabel: "Continue past results",
    },
    scoreboard: {
      View: GameResultsView,
      className: "game-page scoreboard-page",
      header: "game",
      advanceLabel: "Start next hand or stage",
    },
    finished: {
      View: GameResultsView,
      className: "center-page finish-page",
      header: "topbar",
      advanceLabel: "Continue",
    },
  },
};

export const cardPresentations = new Registry<
  string,
  CardPresentation
>().register(partyPresentation);
export function presentationFor(settings: GameSettings) {
  return cardPresentations.get(settings.engineId ?? partyConfig.id);
}
