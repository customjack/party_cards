import type { GameSettings } from "../../engine/types";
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
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const leave = (action: () => void) => {
    if (busy || (dirty && !confirm("Discard unsaved pack changes?"))) return;
    setDirty(false);
    action();
  };
  const back = () => leave(onBack);
  return (
    <main className="page shell editor-page">
      <TopBar onBack={back} onHome={back}>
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
          onClick={() => leave(() => setMode("rules"))}
        >
          Game rules
        </button>
      </nav>
      {mode === "packs" ? (
        <PackEditor
          {...{ dirty, setDirty, busy, setBusy }}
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
