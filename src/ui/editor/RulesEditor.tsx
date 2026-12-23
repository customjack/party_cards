import { engineFor } from "../../engines/cards/party/definition";
import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import type { CardPack, GameSettings } from "../../engines/cards/party/types";
import {
  downloadJson,
  readJson,
  SettingsRepository,
} from "../../services/storage";
import { presentationFor } from "../engines/cardPresentations";
import { EditorActions } from "./EditorActions";

export function RulesEditor({
  repository,
  packs,
  onSaved,
}: {
  repository: SettingsRepository<GameSettings>;
  packs: CardPack[];
  onSaved: () => void;
}) {
  const items = repository.all(),
    [draft, setDraft] = useState<GameSettings>(() => structuredClone(items[0])),
    [dirty, setDirty] = useState(false),
    file = useRef<HTMLInputElement>(null),
    config = engineFor(draft).config,
    { SettingsForm } = presentationFor(draft),
    locked = draft.id === config.defaults.id;
  const select = (settings: GameSettings) => {
    if (dirty && !confirm("Discard your unsaved changes?")) return;
    setDraft(structuredClone(settings));
    setDirty(false);
  };
  return (
    <>
      <section className="editor-heading">
        <div>
          <span className="eyebrow">RULE EDITOR</span>
          <h1>Game rules</h1>
          <p>Build reusable stage structures and table rules.</p>
        </div>
        <EditorActions
          locked={locked}
          dirty={dirty}
          file={file}
          onImport={async ([selected]) => {
            if (!selected) return;
            const imported = repository.import(await readJson(selected));
            setDraft(imported);
            setDirty(false);
            onSaved();
          }}
          onExport={() => downloadJson(`${draft.name}.rules.json`, draft)}
          onSave={() => {
            repository.save(draft);
            setDirty(false);
            onSaved();
          }}
        />
      </section>
      <div className="setup-grid">
        <aside className="setup-sidebar rules-sidebar">
          <section className="panel">
            <div className="panel-title">
              <h2>Saved settings</h2>
              <button
                className="icon-button small"
                onClick={() => select(config.create())}
              >
                <Plus />
              </button>
            </div>
            {items.map((settings) => (
              <div className="pack-library-row" key={settings.id}>
                <button
                  className={`pack-list-item ${settings.id === draft.id ? "active" : ""}`}
                  onClick={() => select(settings)}
                >
                  <b>{settings.name}</b>
                  <span>
                    {settings.rounds.length} stages
                    {settings.id === config.defaults.id ? " · built in" : ""}
                  </span>
                </button>
                {settings.id !== config.defaults.id && (
                  <button
                    className="library-delete"
                    aria-label={`Delete ${settings.name}`}
                    onClick={() => {
                      if (!confirm(`Delete “${settings.name}”?`)) return;
                      repository.remove(settings.id);
                      if (draft.id === settings.id) {
                        setDraft(structuredClone(config.defaults));
                        setDirty(false);
                      }
                      onSaved();
                    }}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            ))}
          </section>
        </aside>
        <section className="settings-column">
          {locked && (
            <div className="validation warning">
              <b>Built-in settings.</b> Use + to create editable settings.
            </div>
          )}
          <SettingsForm
            settings={draft}
            packs={packs}
            locked={locked}
            onChange={(settings) => {
              setDraft(settings);
              setDirty(true);
            }}
          />
        </section>
      </div>
    </>
  );
}
