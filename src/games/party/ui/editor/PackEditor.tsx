import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { isBuiltInPack, starterPack } from "../../packs/builtIns";
import type {
  BlackCard,
  CardPack,
  WhiteCard,
} from "../../../../engines/cards/party/types";
import { normalizePack } from "../../packs/packNormalization";
import { PackRepository } from "../../packs/PackRepository";
import { downloadJson, readJson } from "../../../../services/storage";
import { compressImage } from "../../../../services/images";
import { EditorActions } from "./EditorActions";
import { CardList } from "./CardList";

export function PackEditor({
  repository,
  onSaved,
}: {
  repository: PackRepository;
  onSaved: () => void;
}) {
  const packs = repository.all(),
    [draft, setDraft] = useState<CardPack>(() => structuredClone(packs[0])),
    [dirty, setDirty] = useState(false),
    file = useRef<HTMLInputElement>(null),
    locked = isBuiltInPack(draft.id);
  const select = (pack: CardPack) => {
    if (dirty && !confirm("Discard your unsaved changes?")) return;
    setDraft(structuredClone(pack));
    setDirty(false);
  };
  const update = (changes: Partial<CardPack>) => {
    setDraft({ ...draft, ...changes, updatedAt: new Date().toISOString() });
    setDirty(true);
  };
  const uploadImage = async (
    kind: "black" | "white",
    cardId: string,
    file: File,
  ) => {
    const image = await compressImage(file);
    setDraft((current) => {
      const field = kind === "black" ? "blackCards" : "whiteCards";
      if (!current[field].some((card) => card.id === cardId)) return current;
      return {
        ...current,
        images: { ...current.images, [image.id]: image.data },
        [field]: current[field].map((card) =>
          card.id === cardId ? { ...card, imageId: image.id } : card,
        ),
        updatedAt: new Date().toISOString(),
      };
    });
    setDirty(true);
  };
  const fresh = () => {
    const now = new Date().toISOString();
    select({
      schemaVersion: 1,
      id: crypto.randomUUID(),
      name: "New card pack",
      description: "",
      author: "",
      tags: [],
      blackCards: [],
      whiteCards: [],
      createdAt: now,
      updatedAt: now,
    });
  };
  return (
    <>
      <section className="editor-heading">
        <div>
          <span className="eyebrow">CONTENT EDITOR</span>
          <h1>Card packs</h1>
          <p>Build reusable black prompt and white response decks.</p>
        </div>
        <EditorActions
          locked={locked}
          dirty={dirty}
          file={file}
          multiple
          onImport={async (selectedFiles) => {
            const failed: string[] = [];
            let latest: CardPack | undefined;
            for (const selected of selectedFiles) {
              try {
                latest = await repository.import(await readJson(selected));
              } catch (error) {
                failed.push(
                  `${selected.name}: ${error instanceof Error ? error.message : "Could not import"}`,
                );
              }
            }
            if (latest) {
              setDraft(latest);
              setDirty(false);
              onSaved();
            }
            if (failed.length) alert(failed.join("\n"));
          }}
          onExport={() => {
            try {
              downloadJson(`${draft.name}.cards.json`, normalizePack(draft));
            } catch (error) {
              alert(String(error));
            }
          }}
          onSave={async () => {
            try {
              await repository.save(draft);
              setDirty(false);
              onSaved();
            } catch {
              alert(
                "Could not save this pack. Browser storage may be full. Export your pack to keep a backup.",
              );
            }
          }}
        />
      </section>
      <div className="editor-grid">
        <aside className="panel library">
          <div className="panel-title">
            <h2>Your packs</h2>
            <button className="icon-button small" onClick={fresh}>
              <Plus />
            </button>
          </div>
          {packs.map((pack) => (
            <div className="pack-library-row" key={pack.id}>
              <button
                className={`pack-list-item ${pack.id === draft.id ? "active" : ""}`}
                onClick={() => select(pack)}
              >
                <b>{pack.name}</b>
                <span>
                  {pack.blackCards.length} black · {pack.whiteCards.length}{" "}
                  white
                  {isBuiltInPack(pack.id) ? " · built in" : ""}
                </span>
              </button>
              {!isBuiltInPack(pack.id) && (
                <button
                  className="library-delete"
                  aria-label={`Delete ${pack.name}`}
                  onClick={async () => {
                    if (!confirm(`Delete “${pack.name}”?`)) return;
                    try {
                      await repository.remove(pack.id);
                    } catch {
                      alert("Could not delete this pack from browser storage.");
                      return;
                    }
                    if (draft.id === pack.id) {
                      setDraft(structuredClone(starterPack));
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
        </aside>
        <div className="panel pack-form">
          {locked && (
            <div className="validation warning">
              <b>Built-in pack.</b> Export it or use + to create an editable
              pack.
            </div>
          )}
          <fieldset disabled={locked} className="pack-metadata">
            <div className="settings-grid">
              <label className="field">
                <span>Pack name</span>
                <input
                  value={draft.name}
                  onChange={(event) =>
                    update({ name: event.target.value.slice(0, 60) })
                  }
                />
              </label>
              <label className="field">
                <span>Author</span>
                <input
                  value={draft.author}
                  onChange={(event) =>
                    update({ author: event.target.value.slice(0, 40) })
                  }
                />
              </label>
            </div>
            <label className="field">
              <span>Description</span>
              <textarea
                value={draft.description}
                onChange={(event) =>
                  update({ description: event.target.value.slice(0, 240) })
                }
              />
            </label>
          </fieldset>
          <CardList
            readOnly={locked}
            title="Black prompt cards"
            cards={draft.blackCards}
            kind="black"
            images={draft.images ?? {}}
            onImage={(id, file) => uploadImage("black", id, file)}
            onChange={(cards) => update({ blackCards: cards as BlackCard[] })}
          />
          <CardList
            readOnly={locked}
            title="White response cards"
            cards={draft.whiteCards}
            kind="white"
            images={draft.images ?? {}}
            onImage={(id, file) => uploadImage("white", id, file)}
            onChange={(cards) => update({ whiteCards: cards as WhiteCard[] })}
          />
        </div>
      </div>
    </>
  );
}
