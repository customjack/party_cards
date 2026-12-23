import styles from "./styles/index.css?inline";
import type { ComponentType } from "react";
import {
  PersonalSettingsButton,
  PersonalSettingsProvider,
} from "./ui/personal/PersonalSettings";
import { defineGamePlugin } from "../GamePlugin";
import type { PartyGame } from "./definition";
import type { LobbySnapshot } from "./engine/types";
import { PackRepository } from "./packs/PackRepository";
import { SettingsRepository } from "../../services/storage";
import { Editor } from "./ui/editor/Editor";
import { Lobby } from "./ui/lobby/Lobby";
import {
  createPresentation,
  PresentationContext,
  type CardPresentation,
} from "./ui/presentation";

export function createCardApplication({
  definition,
  title,
  Heading,
  Artwork,
  views,
}: {
  definition: PartyGame;
  title: string;
  Heading?: ComponentType;
  Artwork?: ComponentType;
  views?: Partial<Omit<CardPresentation, "config" | "phases">> & {
    phases?: Partial<CardPresentation["phases"]>;
  };
}) {
  const base = createPresentation(definition);
  const presentation = {
    ...base,
    ...views,
    phases: { ...base.phases, ...views?.phases },
  };
  return defineGamePlugin({
    definition,
    SettingsButton: PersonalSettingsButton,
    Provider: ({ children }) => (
      <PresentationContext.Provider value={presentation}>
        <style data-game={definition.config.id}>{styles}</style>
        <PersonalSettingsProvider>{children}</PersonalSettingsProvider>
      </PresentationContext.Provider>
    ),
    title,
    Heading,
    Artwork,
    homeClass: "cards-home",
    async load() {
      const packs = new PackRepository();
      try {
        await packs.load();
      } catch {
        throw new Error(
          "Card storage could not be opened. Allow browser storage for this site and try again.",
        );
      }
      return {
        packs,
        available: packs.all(),
        settings: new SettingsRepository(definition.config),
      };
    },
    resources: (store) => store.available,
    accepts(snapshot): snapshot is LobbySnapshot {
      const { settings, phase, game } = snapshot;
      if (
        settings?.schemaVersion !== definition.config.defaults.schemaVersion ||
        !Array.isArray(snapshot.players) ||
        !("rounds" in settings) ||
        !Array.isArray(settings.rounds) ||
        !("winCondition" in settings) ||
        !settings.winCondition ||
        !("selectedPackIds" in snapshot) ||
        !Array.isArray(snapshot.selectedPackIds)
      )
        return false;
      if (phase === "lobby") return true;
      return (
        Object.hasOwn(presentation.phases, phase) &&
        !!game &&
        typeof game === "object" &&
        "roundIndex" in game &&
        typeof game.roundIndex === "number" &&
        !!settings.rounds[game.roundIndex] &&
        "hands" in game &&
        "blackCard" in game &&
        "scores" in game &&
        "reactions" in game &&
        "submissions" in game &&
        "lockedPlayerIds" in game &&
        "revealOrder" in game
      );
    },
    Room: ({ store, ...props }) => (
      <Lobby
        {...props}
        packs={store?.available ?? []}
        settingsRepo={store?.settings}
      />
    ),
    editor: {
      description: "Manage card packs and saved game rules.",
      Screen: ({ store, onBack }) => (
        <Editor
          packsRepo={store.packs}
          settingsRepo={store.settings}
          onBack={onBack}
        />
      ),
    },
  });
}
