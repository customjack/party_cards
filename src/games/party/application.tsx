import {
  PersonalSettingsButton,
  PersonalSettingsProvider,
} from "./ui/personal/PersonalSettings";
import { defineGame } from "../../ui/application/GameApplication";
import { partyGame } from "./definition";
import type { LobbySnapshot } from "../../engines/cards/party/types";
import { PackRepository } from "./packs/PackRepository";
import { SettingsRepository } from "../../services/storage";
import { Editor } from "./ui/editor/Editor";
import { Lobby } from "./ui/lobby/Lobby";
import { partyPresentation, PresentationContext } from "./ui/presentation";

export const partyApplication = defineGame({
  definition: partyGame,
  SettingsButton: PersonalSettingsButton,
  Provider: ({ children }) => (
    <PresentationContext.Provider value={partyPresentation}>
      <PersonalSettingsProvider>{children}</PersonalSettingsProvider>
    </PresentationContext.Provider>
  ),
  title: "Party Cards",
  homeClass: "cards-home",
  Heading: () => (
    <h1>
      PARTY
      <br />
      <em>CARDS</em>
    </h1>
  ),
  Artwork: () => (
    <div className="hero-art card-hero" aria-hidden="true">
      <div className="demo-black">My foolproof plan begins with ____.</div>
      <div className="demo-white">three raccoons with a business license</div>
    </div>
  ),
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
      settings: new SettingsRepository(partyGame.config),
    };
  },
  resources: (store) => store.available,
  accepts(snapshot): snapshot is LobbySnapshot {
    return (
      snapshot.settings?.schemaVersion === 1 &&
      "rounds" in snapshot.settings &&
      Array.isArray(snapshot.settings.rounds) &&
      "selectedPackIds" in snapshot &&
      Array.isArray(snapshot.selectedPackIds) &&
      (snapshot.phase === "lobby" ||
        (!!snapshot.game &&
          Object.hasOwn(partyPresentation.phases, snapshot.phase)))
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
