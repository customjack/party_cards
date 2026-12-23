import { PresetSelect } from "../settings/PresetSelect";
import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import type { CardPack, GameSettings } from "../../engine/types";
import {
  downloadJson,
  readJson,
  SettingsRepository,
} from "../../../../services/storage";
import { useCardPresentation } from "../presentation";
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
    { config, SettingsForm, ruleSections } = useCardPresentation(),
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
      <section className="rules-editor">
        <header className="rules-bar">
          <PresetSelect items={items} settings={draft} onSelect={select} />
          <button
            type="button"
            className="button compact secondary"
            onClick={() => select(config.create())}
          >
            <Plus /> New preset
          </button>
          {!locked && items.some((item) => item.id === draft.id) && (
            <button
              type="button"
              className="rule-icon"
              aria-label="Delete preset"
              title="Delete preset"
              onClick={() => {
                if (!confirm(`Delete “${draft.name}”?`)) return;
                repository.remove(draft.id);
                setDraft(structuredClone(config.defaults));
                setDirty(false);
                onSaved();
              }}
            >
              <Trash2 />
            </button>
          )}
          {locked ? (
            <p>Built-in preset · Create a new preset to edit these rules.</p>
          ) : dirty ? (
            <p role="status">Unsaved changes</p>
          ) : null}
        </header>
        <SettingsForm
          key={draft.id}
          sections={ruleSections}
          stageTemplate={config.defaults.rounds[0]}
          settings={draft}
          packs={packs}
          locked={locked}
          onChange={(settings) => {
            setDraft(settings);
            setDirty(true);
          }}
        />
      </section>
    </>
  );
}
