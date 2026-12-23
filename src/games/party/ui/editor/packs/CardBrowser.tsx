import { useMemo, useState, useRef } from "react";
import {
  Plus,
  ClipboardPaste,
  Search,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Image,
  Files,
} from "lucide-react";
import type { CardPack } from "../../../engine/types";
import {
  PackBuilder,
  type Deck,
  type PackCard,
} from "../../../packs/PackBuilder";
import { CardDialog, PasteDialog } from "./CardDialog";
import { CopyCards } from "./PackTransfer";

const pageSize = 25;
const pageFor = (length: number) => Math.max(1, Math.ceil(length / pageSize));
const describe = (card: PackCard) =>
  "blank" in card && card.blank
    ? "Blank card · Player writes a response"
    : card.text || card.imageAlt || "Image card";

export function CardBrowser({
  draft,
  packs,
  deck,
  locked,
  dirty,
  open,
  update,
  startAtEnd,
}: {
  draft: CardPack;
  packs: CardPack[];
  deck: Deck;
  locked: boolean;
  dirty: boolean;
  open: (pack: CardPack, deck: Deck) => void;
  update: (changes: Partial<CardPack>) => void;
  startAtEnd: boolean;
}) {
  const cards = draft[deck],
    black = deck === "blackCards";
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all");
  const [page, setPage] = useState(() =>
    startAtEnd ? pageFor(cards.length) : 1,
  );
  const [selected, setSelected] = useState(new Set<number>());
  const [dialog, setDialog] = useState<"add" | "paste" | "copy" | number>();
  const close = () => setDialog(undefined);
  const list = useRef<HTMLDivElement>(null);
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return cards.flatMap((card, index) => {
      if (filter === "images" && !card.imageId) return [];
      if (filter === "multi" && !("pick" in card && card.pick > 1)) return [];
      if (filter === "blank" && !("blank" in card && card.blank)) return [];
      return !needle ||
        `${describe(card)} ${card.imageAlt ?? ""}`
          .toLowerCase()
          .includes(needle)
        ? [index]
        : [];
    });
  }, [cards, filter, query]);
  const pages = pageFor(matches.length),
    current = Math.min(pages, page);
  const start = (current - 1) * pageSize,
    visible = matches.slice(start, start + pageSize);
  const go = (next: number) => {
    setPage(next);
    list.current?.scrollTo(0, 0);
  };
  const reset = () => {
    setSelected(new Set());
    go(1);
  };
  const finish = (length: number) => {
    close();
    setSelected(new Set());
    setFilter("all");
    setQuery("");
    setPage(pageFor(length));
    requestAnimationFrame(() => {
      if (list.current) list.current.scrollTop = list.current.scrollHeight;
    });
  };
  const apply = (added: PackCard[], images = draft.images) => {
    const next = [...cards];
    if (typeof dialog === "number") {
      next[dialog] = added[0];
      // An edit may remove a card from the current search results.
      if (query || filter !== "all") setSelected(new Set());
      close();
    } else {
      for (const item of added) next.push(item);
      finish(next.length);
    }
    update({ [deck]: next, images });
  };
  const duplicate = (indexes: Set<number>) => {
    const next = new PackBuilder(draft).append(draft, deck, indexes).build();
    update(next);
    finish(next[deck].length);
  };
  const remove = (indexes: Set<number>) => {
    if (
      !confirm(
        `Remove ${indexes.size} ${indexes.size === 1 ? "card" : "cards"} from this draft?`,
      )
    )
      return;
    const remaining = cards.filter((_, index) => !indexes.has(index));
    update({ [deck]: remaining });
    setSelected(new Set());
    setPage(Math.min(current, pageFor(matches.length - indexes.size)));
  };
  return (
    <>
      <div className="deck-tools">
        <label className="deck-search">
          <Search />
          <input
            type="search"
            aria-label="Search cards"
            placeholder="Search…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              reset();
            }}
          />
        </label>
        <select
          aria-label="Filter cards"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            reset();
          }}
        >
          <option value="all">All cards</option>
          <option value="images">With images</option>
          {black ? (
            <option value="multi">Pick multiple</option>
          ) : (
            <option value="blank">Blank cards</option>
          )}
        </select>
        {!locked && (
          <>
            <button
              className="button compact primary"
              onClick={() => setDialog("add")}
            >
              <Plus />
              Add card
            </button>
            <button
              className="button compact secondary"
              onClick={() => setDialog("paste")}
            >
              <ClipboardPaste />
              Paste list
            </button>
            {!black && (
              <button
                className="button compact secondary"
                onClick={() =>
                  apply([{ id: crypto.randomUUID(), text: "", blank: true }])
                }
              >
                Add blank card
              </button>
            )}
          </>
        )}
      </div>
      <div className="deck-summary">
        <label>
          <input
            type="checkbox"
            aria-label="Select all matches"
            disabled={!matches.length}
            checked={!!matches.length && selected.size === matches.length}
            onChange={(e) =>
              setSelected(new Set(e.target.checked ? matches : []))
            }
          />{" "}
          {selected.size
            ? selected.size + " selected"
            : matches.length + (matches.length === 1 ? " card" : " cards")}
        </label>
        {selected.size > 0 && (
          <div className="deck-bulk">
            <button
              className="text-button"
              onClick={() => setSelected(new Set())}
            >
              Clear
            </button>
            {!locked && (
              <>
                <button
                  className="text-button"
                  onClick={() => duplicate(selected)}
                >
                  Duplicate
                </button>
                <button
                  className="text-button danger"
                  onClick={() => remove(selected)}
                >
                  Delete
                </button>
              </>
            )}
            <button
              className="text-button"
              disabled={dirty}
              onClick={() => setDialog("copy")}
            >
              Copy to…
            </button>
            {dirty && <small>Save before copying to another pack.</small>}
          </div>
        )}
        {pages > 1 && (
          <div className="deck-pages">
            <button
              className="rule-icon"
              aria-label="Previous page"
              disabled={current === 1}
              onClick={() => go(current - 1)}
            >
              <ChevronLeft />
            </button>
            <label>
              Page{" "}
              <input
                key={current}
                type="number"
                aria-label="Page number"
                min={1}
                max={pages}
                defaultValue={current}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                onBlur={(e) => {
                  const next = Math.min(
                    pages,
                    Math.max(1, Math.floor(+e.target.value) || current),
                  );
                  e.target.value = String(next);
                  go(next);
                }}
              />{" "}
              of {pages}
            </label>
            <button
              className="rule-icon"
              aria-label="Next page"
              disabled={current === pages}
              onClick={() => go(current + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <div className="deck-list" ref={list}>
        {!visible.length && (
          <div className="deck-empty">
            <Files />
            <h3>
              {cards.length
                ? "No matching cards"
                : "No " + (black ? "prompts" : "responses") + " yet"}
            </h3>
            {cards.length ? (
              <button
                className="text-button"
                onClick={() => {
                  setFilter("all");
                  setQuery("");
                  reset();
                }}
              >
                Clear filters
              </button>
            ) : (
              !locked && (
                <p>Add one card or paste a list with one card per line.</p>
              )
            )}
          </div>
        )}
        {visible.map((index) => {
          const card = cards[index];
          return (
            <div key={index} className="deck-row">
              <input
                type="checkbox"
                aria-label={`Select card ${index + 1}`}
                checked={selected.has(index)}
                onChange={(e) => {
                  const next = new Set(selected);
                  if (e.target.checked) next.add(index);
                  else next.delete(index);
                  setSelected(next);
                }}
              />
              <button className="deck-entry" onClick={() => setDialog(index)}>
                <span>{index + 1}</span>
                <b>{describe(card)}</b>
                {card.imageId && <Image aria-label="Image" />}
                {"pick" in card && <small>Pick {card.pick}</small>}
              </button>
              {!locked ? (
                <>
                  <button
                    className="rule-icon"
                    title="Duplicate card"
                    aria-label={`Duplicate card ${index + 1}`}
                    onClick={() => duplicate(new Set([index]))}
                  >
                    <Copy />
                  </button>
                  <button
                    className="rule-icon danger"
                    title="Delete card"
                    aria-label={`Delete card ${index + 1}`}
                    onClick={() => remove(new Set([index]))}
                  >
                    <Trash2 />
                  </button>
                </>
              ) : (
                <ChevronRight />
              )}
            </div>
          );
        })}
      </div>
      {dialog === "copy" ? (
        <CopyCards {...{ packs, draft, deck, selected, close, open }} />
      ) : dialog === "paste" ? (
        <PasteDialog {...{ deck, close, apply }} />
      ) : (
        dialog !== undefined && (
          <CardDialog
            {...{ deck, close, apply, locked }}
            images={draft.images ?? {}}
            initial={dialog === "add" ? undefined : cards[dialog]}
          />
        )
      )}
    </>
  );
}
