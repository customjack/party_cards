import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { CardPack } from "../../../engine/types";
import { isBuiltInPack } from "../../../packs/builtIns";
import { emptyPack, PackBuilder, type Deck } from "../../../packs/PackBuilder";
import { PackDialog } from "./CardDialog";

const count = (n: number, noun: string) =>
  n + " " + noun + (n === 1 ? "" : "s");

export function PackOptions({ packs }: { packs: CardPack[] }) {
  return packs.map((pack) => (
    <option key={pack.id} value={pack.id}>
      {pack.name} · {count(pack.blackCards.length, "prompt")} ·{" "}
      {count(pack.whiteCards.length, "response")}
      {isBuiltInPack(pack.id) ? " · Built in" : ""}
    </option>
  ));
}

type TransferProps = {
  packs: CardPack[];
  draft: CardPack;
  open: (pack: CardPack, deck: Deck) => void;
};
export function MergePacks({ packs, draft, open }: TransferProps) {
  const sources = packs.filter((p) => p.id !== draft.id);
  const [id, setId] = useState("");
  const source = sources.find((p) => p.id === id) ?? sources[0];
  const [prompts, setPrompts] = useState(true),
    [responses, setResponses] = useState(true);
  if (!source) return <p>Import or create another pack to merge.</p>;
  const black = prompts ? source.blackCards.length : 0,
    white = responses ? source.whiteCards.length : 0;
  return (
    <section className="pack-section rule-group">
      <h3>Merge into {draft.name}</h3>
      <label className="field">
        <span>Copy from</span>
        <select value={source.id} onChange={(e) => setId(e.target.value)}>
          <PackOptions packs={sources} />
        </select>
      </label>
      <div className="pack-choices">
        <label>
          <input
            type="checkbox"
            disabled={!source.blackCards.length}
            checked={!!source.blackCards.length && prompts}
            onChange={(e) => setPrompts(e.target.checked)}
          />{" "}
          {count(source.blackCards.length, "prompt")}
        </label>
        <label>
          <input
            type="checkbox"
            disabled={!source.whiteCards.length}
            checked={!!source.whiteCards.length && responses}
            onChange={(e) => setResponses(e.target.checked)}
          />{" "}
          {count(source.whiteCards.length, "response")}
        </label>
      </div>
      <p>
        After merging, this draft will have{" "}
        {count(draft.blackCards.length + black, "prompt")} and{" "}
        {count(draft.whiteCards.length + white, "response")}. Repeated cards are
        kept. The source pack stays unchanged.
      </p>
      <button
        className="button primary compact"
        disabled={!black && !white}
        onClick={() => {
          const builder = new PackBuilder(draft);
          if (black) builder.append(source, "blackCards");
          if (white) builder.append(source, "whiteCards");
          open(builder.build(), black ? "blackCards" : "whiteCards");
        }}
      >
        Merge {count(black + white, "card")} <ArrowRight />
      </button>
    </section>
  );
}

export function CopyCards({
  packs,
  draft,
  deck,
  selected,
  close,
  open,
}: TransferProps & {
  deck: Deck;
  selected: ReadonlySet<number>;
  close: () => void;
}) {
  const [id, setId] = useState("");
  const targets = packs.filter(
    (pack) => !isBuiltInPack(pack.id) && pack.id !== draft.id,
  );
  return (
    <PackDialog
      title={`Copy ${selected.size} ${selected.size === 1 ? "card" : "cards"}`}
      close={close}
    >
      <label className="field">
        <span>Destination</span>
        <select value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">New card pack</option>
          <PackOptions packs={targets} />
        </select>
      </label>
      <p>
        Review the destination draft before saving. The source stays unchanged.
      </p>
      <button
        className="button primary compact"
        onClick={() => {
          const target = targets.find((p) => p.id === id) ?? emptyPack();
          open(
            new PackBuilder(target).append(draft, deck, selected).build(),
            deck,
          );
        }}
      >
        Open draft <ArrowRight />
      </button>
    </PackDialog>
  );
}
