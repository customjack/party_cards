import { Plus, Trash2 } from "lucide-react";
import type {
  BlackCard,
  WhiteCard,
} from "../../../../engines/cards/party/types";
import { CardImage } from "../cards/CardImage";
import { CardPreview } from "../cards/CardPreview";
import { ImageUpload } from "../cards/ImageUpload";
import { cardsToPick } from "../../../../engines/cards/party/rules/cardRules";

export function CardList({
  readOnly = false,
  title,
  cards,
  kind,
  images,
  onImage,
  onChange,
}: {
  readOnly?: boolean;
  images: Record<string, string>;
  onImage: (id: string, file: File) => Promise<void>;
  title: string;
  cards: (BlackCard | WhiteCard)[];
  kind: "black" | "white";
  onChange: (cards: (BlackCard | WhiteCard)[]) => void;
}) {
  const add = () =>
    onChange([
      ...cards,
      kind === "black"
        ? { id: crypto.randomUUID(), text: "", pick: 1 }
        : { id: crypto.randomUUID(), text: "" },
    ]);
  const addBlank = () =>
    onChange([...cards, { id: crypto.randomUUID(), text: "", blank: true }]);
  return (
    <section className={`card-editor-list ${kind}`}>
      <div className="prompt-heading">
        <div>
          <h2>{title}</h2>
          <p>{cards.length} in this pack</p>
        </div>
        <div className="button-row">
          {kind === "white" && (
            <button
              type="button"
              className="button secondary compact"
              onClick={addBlank}
              disabled={readOnly}
            >
              <Plus /> Add blank card
            </button>
          )}
          <button
            type="button"
            className="button primary compact"
            onClick={add}
            disabled={readOnly}
          >
            <Plus /> Add card
          </button>
        </div>
      </div>
      <div className="prompt-card-list">
        {cards.map((card, index) => (
          <details
            className={`prompt-editor-card ${kind === "black" ? "black-card-editor" : ""}`}
            key={card.id}
            ref={(element) => {
              if (element && !element.dataset.initialized) {
                element.open = false;
                element.dataset.initialized = "true";
              }
            }}
          >
            <summary>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <b>
                {(card as WhiteCard).blank
                  ? "Blank card · player writes the response"
                  : card.text ||
                    (card.imageId ? "Image card" : `New ${kind} card`)}
              </b>
              <button
                type="button"
                aria-label={`Delete card ${index + 1}`}
                disabled={readOnly}
                onClick={(event) => {
                  event.preventDefault();
                  onChange(cards.filter((_, itemIndex) => itemIndex !== index));
                }}
              >
                <Trash2 />
              </button>
            </summary>
            <div>
              <CardPreview card={card} kind={kind} images={images} />
              <fieldset disabled={readOnly} className="card-edit-fields">
                {(card as WhiteCard).blank ? (
                  <div className="blank-card-note">
                    The player who draws this card can type any response before
                    playing it.
                  </div>
                ) : (
                  <label className="field">
                    <span>{kind === "black" ? "Prompt" : "Response"}</span>
                    <textarea
                      placeholder={
                        kind === "black"
                          ? "Use ____ for each blank."
                          : "Response text"
                      }
                      value={card.text}
                      onChange={(event) =>
                        onChange(
                          cards.map((item, itemIndex) =>
                            itemIndex === index
                              ? (() => {
                                  const text = event.target.value.slice(
                                    0,
                                    kind === "black" ? 300 : 180,
                                  );
                                  return kind === "black"
                                    ? {
                                        ...item,
                                        text,
                                        pick: item.imageId
                                          ? (item as BlackCard).pick
                                          : cardsToPick(text),
                                      }
                                    : { ...item, text };
                                })()
                              : item,
                          ),
                        )
                      }
                    />
                  </label>
                )}
                {!(card as WhiteCard).blank && (
                  <>
                    {card.imageId && (
                      <CardImage
                        expandable={false}
                        data={images[card.imageId]}
                        alt={card.imageAlt || card.text || "Card image"}
                      />
                    )}
                    <ImageUpload onUpload={(file) => onImage(card.id, file)} />
                    {card.imageId && (
                      <>
                        <label className="field">
                          <span>Image description</span>
                          <input
                            value={card.imageAlt ?? ""}
                            maxLength={300}
                            onChange={(event) =>
                              onChange(
                                cards.map((item) =>
                                  item.id === card.id
                                    ? { ...item, imageAlt: event.target.value }
                                    : item,
                                ),
                              )
                            }
                          />
                        </label>
                        <button
                          type="button"
                          className="button secondary compact remove-card-image"
                          onClick={() =>
                            onChange(
                              cards.map((item) =>
                                item.id === card.id
                                  ? {
                                      ...item,
                                      imageId: undefined,
                                      imageAlt: undefined,
                                      ...(kind === "black"
                                        ? { pick: cardsToPick(item.text) }
                                        : {}),
                                    }
                                  : item,
                              ),
                            )
                          }
                        >
                          Remove image
                        </button>
                        {kind === "black" && (
                          <label className="field">
                            <span>Cards to pick</span>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              defaultValue={(card as BlackCard).pick}
                              onBlur={(event) => {
                                const pick = Math.max(
                                  1,
                                  Math.min(
                                    10,
                                    Math.floor(Number(event.target.value)) || 1,
                                  ),
                                );
                                event.target.value = String(pick);
                                onChange(
                                  cards.map((item) =>
                                    item.id === card.id
                                      ? { ...item, pick }
                                      : item,
                                  ),
                                );
                              }}
                            />
                          </label>
                        )}
                      </>
                    )}
                  </>
                )}
                {kind === "black" && !card.imageId && (
                  <small className="inferred-pick">
                    {cardsToPick(card.text)} card
                    {cardsToPick(card.text) === 1 ? "" : "s"} will be played
                  </small>
                )}
              </fieldset>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
