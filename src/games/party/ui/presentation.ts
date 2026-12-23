import type { PartyGame } from "../definition";
import { PartyTurn } from "../snapshots/PartyTurn";
import type { ComponentType } from "react";
import { createContext, useContext } from "react";

import type { LobbySnapshot } from "../engine/types";
import type { GameScreenProps } from "./game/GameScreenProps";
import { AnsweringView } from "./game/views/AnsweringView";
import { JudgingView } from "./game/views/JudgingView";
import { GameResultsView } from "./game/views/GameResultsView";
import { defaultRuleSections, type RuleSections } from "./settings/sections";
import { SettingsForm } from "./settings/SettingsForm";

type PhaseView = {
  View: ComponentType<GameScreenProps>;
  className: string;
  advanceLabel: string;
  header: "game" | "topbar";
};

export interface CardPresentation {
  config: PartyGame["config"];
  ruleSections: RuleSections;
  SettingsForm: typeof SettingsForm;
  turnFor(snapshot: LobbySnapshot, playerId: string): PartyTurn;
  minimumLobbyPlayers: number;
  phases: Record<Exclude<LobbySnapshot["phase"], "lobby">, PhaseView>;
}

const cards = {
  className: "game-page cards-game-page",
  header: "game",
} as const;
export function createPresentation(game: PartyGame): CardPresentation {
  const rules = game.createRules();
  return {
    config: game.config,
    turnFor: (snapshot, id) => new PartyTurn(snapshot, id, rules),
    ruleSections: defaultRuleSections,
    SettingsForm,
    minimumLobbyPlayers: 3,
    phases: {
      answering: {
        ...cards,
        View: AnsweringView,
        advanceLabel: "Reveal answers now",
      },
      reveal: {
        ...cards,
        View: JudgingView,
        advanceLabel: "Start judging now",
      },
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
}
export const PresentationContext = createContext<CardPresentation | null>(null);
export function useCardPresentation() {
  const presentation = useContext(PresentationContext);
  if (!presentation) throw new Error("Missing card presentation.");
  return presentation;
}
