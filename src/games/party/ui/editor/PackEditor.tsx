import { Plus, Trash2, Copy, Merge, Info } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { isBuiltInPack, starterPack } from "../../packs/builtIns";
import type { CardPack } from "../../engine/types";
import { normalizePack } from "../../packs/packNormalization";
import type { PackRepository } from "../../packs/PackRepository";
import { emptyPack, PackBuilder, type Deck } from "../../packs/PackBuilder";
import { downloadJson, readJson } from "../../../../services/storage";
import { EditorActions } from "./EditorActions";
import { CardBrowser } from "./packs/CardBrowser";
import { MergePacks, PackOptions } from "./packs/PackTransfer";

type Section = Deck | "details" | "merge";
export function PackEditor({
  repository,
  onSaved,
  dirty,
  setDirty,
  busy,
  setBusy,
}: {
  repository: PackRepository;
  onSaved: () => void;
  dirty: boolean;
  setDirty: (value: boolean) => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
}) {
  const [packs, setPacks] = useState(() => repository.all());
  const [draft, setDraft] = useState(packs[0]);
  const [section, setSection] = useState<Section>("blackCards");
  const [startAtEnd, setStartAtEnd] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const locked = isBuiltInPack(draft.id),
    saved = packs.some((p) => p.id === draft.id);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const canSwitch = () => !dirty || confirm("Discard unsaved pack changes?");
  const show = (
    pack: CardPack,
    tab: Section = "blackCards",
    changed = false,
    end = false,
  ) => {
    setDraft(pack);
    setSection(tab);
    setDirty(changed);
    setStartAtEnd(end);
  };
  const open = (pack: CardPack, deck: Deck) => show(pack, deck, true, true);
  const update = (changes: Partial<CardPack>) => {
    setDraft({ ...draft, ...changes, updatedAt: new Date().toISOString() });
    setDirty(true);
  };
  const persist = async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
      setPacks(repository.all());
      onSaved();
    } catch (error) {
      alert(
        "Could not update browser storage. Export your changes to keep a backup. " +
          String(error),
      );
    } finally {
      setBusy(false);
    }
  };
  const tabs: {
    id: Section;
    label: string;
    count?: number;
    icon?: typeof Info;
  }[] = [
    { id: "blackCards", label: "Prompts", count: draft.blackCards.length },
    { id: "whiteCards", label: "Responses", count: draft.whiteCards.length },
    { id: "details", label: "Pack details", icon: Info },
  ];
  if (!locked) tabs.push({ id: "merge", label: "Merge packs", icon: Merge });
  return (
    <div className="pack-workspace" inert={busy} aria-busy={busy}>
      <section className="editor-heading">
        <div>
          <span className="eyebrow">CONTENT EDITOR</span>
          <h1>Card packs</h1>
          <p role="status">
            {dirty
              ? "Unsaved changes · Save to keep this draft."
              : locked
                ? "Built-in pack · Duplicate to edit or select cards to copy."
                : "Select cards to copy them between packs."}
          </p>
        </div>
        <EditorActions
          locked={locked}
          dirty={dirty}
          file={file}
          multiple
          onImport={(files) => {
            if (!canSwitch()) return;
            return persist(async () => {
              const failed: string[] = [];
              let latest: CardPack | undefined;
              for (const file of files) {
                try {
                  latest = await repository.import(await readJson(file));
                } catch (error) {
                  failed.push(file.name + " · " + String(error));
                }
              }
              if (latest) show(latest);
              if (failed.length) alert(failed.join("\n"));
            });
          }}
          onExport={() => {
            try {
              downloadJson(draft.name + ".cards.json", normalizePack(draft));
            } catch (error) {
              alert(String(error));
            }
          }}
          onSave={() =>
            persist(async () => {
              await repository.save(draft);
              setDirty(false);
            })
          }
        />
      </section>
      <section className="pack-studio">
        <header className="pack-bar">
          <label>
            <span>Pack</span>
            <select
              aria-label="Pack"
              value={draft.id}
              onChange={(e) => {
                const next = packs.find((p) => p.id === e.target.value);
                if (next && canSwitch()) show(next);
              }}
            >
              {!saved && (
                <option value={draft.id}>
                  {draft.name || "Untitled"} · Draft
                </option>
              )}
              <PackOptions
                packs={
                  saved
                    ? packs.map((p) => (p.id === draft.id ? draft : p))
                    : packs
                }
              />
            </select>
          </label>
          <button
            className="button primary compact"
            onClick={() => {
              if (canSwitch()) show(emptyPack(), "details", true);
            }}
          >
            <Plus />
            New pack
          </button>
          <button
            className="button secondary compact"
            onClick={() => {
              if (
                !dirty ||
                confirm(
                  "Continue with a copy of this draft? The original will keep its last saved version.",
                )
              )
                show(PackBuilder.duplicate(draft), "details", true);
            }}
          >
            <Copy />
            Duplicate pack
          </button>
          {saved && !locked && (
            <button
              className="rule-icon danger"
              aria-label="Delete pack"
              title="Delete pack"
              onClick={() => {
                if (confirm(`Delete “${draft.name}” and discard its changes?`))
                  void persist(async () => {
                    await repository.remove(draft.id);
                    show(starterPack);
                  });
              }}
            >
              <Trash2 />
            </button>
          )}
        </header>
        <div className="pack-tabs" role="group" aria-label="Pack sections">
          {tabs.map(({ id, label, count, icon: Icon }) => (
            <button
              key={id}
              aria-pressed={section === id}
              onClick={() => {
                setSection(id);
                setStartAtEnd(false);
              }}
            >
              {Icon ? <Icon /> : <i className={id} />} {label}{" "}
              {count !== undefined && <span>{count}</span>}
            </button>
          ))}
        </div>
        {section === "details" ? (
          <fieldset
            className="pack-section pack-metadata rule-group"
            disabled={locked}
          >
            <h3>Pack details</h3>
            <div className="rule-fields">
              <label className="mini-field">
                <span>Pack name</span>
                <input
                  maxLength={60}
                  value={draft.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </label>
              <label className="mini-field">
                <span>Author</span>
                <input
                  maxLength={40}
                  value={draft.author}
                  onChange={(e) => update({ author: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Description</span>
                <textarea
                  maxLength={240}
                  value={draft.description}
                  onChange={(e) => update({ description: e.target.value })}
                />
              </label>
            </div>
          </fieldset>
        ) : section === "merge" ? (
          <MergePacks {...{ packs, draft, open }} />
        ) : (
          <CardBrowser
            key={draft.id + section}
            deck={section}
            {...{ draft, packs, locked, dirty, open, update, startAtEnd }}
          />
        )}
      </section>
    </div>
  );
}
