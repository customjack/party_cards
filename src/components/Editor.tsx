import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { PackRepository, SettingsRepository } from "../services/storage";
import { PackEditor } from "./editor/PackEditor";
import { RulesEditor } from "./editor/RulesEditor";

export function Editor({
  packsRepo,
  settingsRepo,
  onBack,
}: {
  packsRepo: PackRepository;
  settingsRepo: SettingsRepository;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<"packs" | "rules">("packs"),
    [, forceUpdate] = useState(0);
  return (
    <main className="page shell editor-page">
      <header className="topbar">
        <button className="icon-button" onClick={onBack}>
          <ArrowLeft />
        </button>
        <a className="brand" onClick={onBack}>
          PARTY CARDS
        </a>
        <span className="status-pill">EDITOR</span>
      </header>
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
