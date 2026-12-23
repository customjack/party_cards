import type { GameSettings } from "../../../../engines/cards/party/types";
import { TopBar } from "../../../../ui/layout/TopBar";
import { useState } from "react";
import { PackRepository } from "../../packs/PackRepository";
import { SettingsRepository } from "../../../../services/storage";
import { PackEditor } from "./PackEditor";
import { RulesEditor } from "./RulesEditor";

export function Editor({
  packsRepo,
  settingsRepo,
  onBack,
}: {
  packsRepo: PackRepository;
  settingsRepo: SettingsRepository<GameSettings>;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<"packs" | "rules">("packs"),
    [, forceUpdate] = useState(0);
  return (
    <main className="page shell editor-page">
      <TopBar onBack={onBack} onHome={onBack}>
        <span className="status-pill">EDITOR</span>
      </TopBar>
      <nav className="editor-tabs">
        <button
          className={mode === "packs" ? "active" : ""}
          onClick={() => setMode("packs")}
        >
          Card packs
        </button>
        <button
          className={mode === "rules" ? "active" : ""}
          onClick={() => setMode("rules")}
        >
          Game rules
        </button>
      </nav>
      {mode === "packs" ? (
        <PackEditor
          repository={packsRepo}
          onSaved={() => forceUpdate((value) => value + 1)}
        />
      ) : (
        <RulesEditor
          repository={settingsRepo}
          packs={packsRepo.all()}
          onSaved={() => forceUpdate((value) => value + 1)}
        />
      )}
    </main>
  );
}
