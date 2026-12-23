import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { compressImage } from "../../../../../services/images";
import { cardsToPick } from "../../../engine/rules/cardRules";
import {
  pastedCards,
  type Deck,
  type PackCard,
} from "../../../packs/PackBuilder";
import { CardImage } from "../../cards/CardImage";
import { CardPreview } from "../../cards/CardPreview";
import { ImageUpload } from "../../cards/ImageUpload";

type DialogProps = { title: string; close: () => void; children: ReactNode };
export function PackDialog({ title, close, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog
      .querySelector<HTMLElement>("textarea:enabled, select:enabled")
      ?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="pack-dialog"
      aria-label={title}
      onCancel={close}
    >
      <header>
        <h2>{title}</h2>
        <button className="rule-icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  );
}

type EditorProps = {
  deck: Deck;
  close: () => void;
  apply: (cards: PackCard[], images?: Record<string, string>) => void;
};
export function PasteDialog({ deck, close, apply }: EditorProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const count = text.split("\n").filter((line) => line.trim()).length;
  return (
    <PackDialog
      title={deck === "blackCards" ? "Paste prompts" : "Paste responses"}
      close={close}
    >
      <label className="field">
        <span>One card per line · Empty lines are skipped</span>
        <textarea
          rows={8}
          spellCheck={false}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button
        className="button primary compact"
        disabled={!count}
        onClick={() => {
          try {
            apply(pastedCards(deck, text));
          } catch (error) {
            setError(String(error));
          }
        }}
      >
        Add {count} {count === 1 ? "card" : "cards"}
      </button>
    </PackDialog>
  );
}

export function CardDialog({
  deck,
  initial,
  images,
  locked,
  close,
  apply,
}: EditorProps & {
  initial?: PackCard;
  images: Record<string, string>;
  locked: boolean;
}) {
  const black = deck === "blackCards";
  const [card, setCard] = useState<PackCard>(
    () =>
      initial ?? {
        id: crypto.randomUUID(),
        text: "",
        ...(black ? { pick: 1 } : {}),
      },
  );
  const [upload, setUpload] = useState<{ id: string; data: string }>();
  const [busy, setBusy] = useState(false);
  const blank = "blank" in card && card.blank;
  const preview = upload ? { ...images, [upload.id]: upload.data } : images;
  const title =
    (locked ? "View " : initial ? "Edit " : "Add ") +
    (black ? "prompt" : "response");
  const valid = blank || card.text.trim() || card.imageId;
  return (
    <PackDialog title={title} close={close}>
      <fieldset className="card-edit-fields" disabled={locked}>
        {blank ? (
          <p>Players write their own response when they draw this card.</p>
        ) : (
          <>
            <label className="field">
              <span>{black ? "Prompt" : "Response"}</span>
              <textarea
                rows={3}
                maxLength={black ? 300 : 180}
                placeholder={
                  black ? "Use ____ for each blank." : "Response text"
                }
                value={card.text}
                onChange={(e) => {
                  const text = e.target.value;
                  setCard({
                    ...card,
                    text,
                    ...(black && !card.imageId
                      ? { pick: cardsToPick(text) }
                      : {}),
                  });
                }}
              />
            </label>
            {black && !card.imageId && (
              <small className="inferred-pick">
                Pick {cardsToPick(card.text)}
              </small>
            )}
            {card.imageId && (
              <>
                <CardImage
                  expandable={false}
                  data={preview[card.imageId]}
                  alt={card.imageAlt || card.text || "Card image"}
                />
                <label className="field">
                  <span>Image description</span>
                  <input
                    maxLength={300}
                    value={card.imageAlt ?? ""}
                    onChange={(e) =>
                      setCard({ ...card, imageAlt: e.target.value })
                    }
                  />
                </label>
                {"pick" in card && (
                  <label className="field">
                    <span>Cards to pick</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      defaultValue={card.pick}
                      onBlur={(e) => {
                        const pick = Math.min(
                          10,
                          Math.max(1, Math.floor(Number(e.target.value)) || 1),
                        );
                        e.target.value = String(pick);
                        setCard({ ...card, pick });
                      }}
                    />
                  </label>
                )}
                {!locked && (
                  <button
                    className="text-button"
                    disabled={busy}
                    onClick={() => {
                      setUpload(undefined);
                      setCard({
                        ...card,
                        imageId: undefined,
                        imageAlt: undefined,
                        ...(black ? { pick: cardsToPick(card.text) } : {}),
                      });
                    }}
                  >
                    Remove image
                  </button>
                )}
              </>
            )}
            {!locked && (
              <ImageUpload
                onUpload={async (file) => {
                  setBusy(true);
                  try {
                    const image = await compressImage(file);
                    setUpload(image);
                    setCard((current) => ({ ...current, imageId: image.id }));
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            )}
          </>
        )}
      </fieldset>
      <div className="card-dialog-actions">
        <CardPreview
          card={card}
          kind={black ? "black" : "white"}
          images={preview}
        />
        {!locked && (
          <button
            className="button primary compact"
            disabled={busy || !valid}
            onClick={() =>
              apply([{ ...card, text: card.text.trim() }], preview)
            }
          >
            {initial ? "Apply changes" : "Add card"}
          </button>
        )}
      </div>
    </PackDialog>
  );
}
