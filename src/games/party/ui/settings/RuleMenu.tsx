import { Plus, ChevronRight } from "lucide-react";
import type { RoundSettings } from "../../engine/types";
import type { RoomSection } from "./sections";

export function RuleMenu({
  sections,
  rounds,
  selected,
  select,
  add,
  locked,
}: {
  sections: RoomSection[];
  rounds: RoundSettings[];
  selected: string;
  select: (id: string) => void;
  add: () => void;
  locked: boolean;
}) {
  const stages = rounds.map((round, index) => ({
    id: "stage/" + round.id,
    label: round.name || "Untitled stage",
    number: index + 1,
    summary: `${round.hands} ${round.hands === 1 ? "hand" : "hands"} · ${round.handSize} cards`,
  }));
  const itemProps = (id: string) => ({
    type: "button" as const,
    "aria-current": selected === id ? ("page" as const) : undefined,
    onClick: () => select(id),
  });
  return (
    <aside className="rule-menu" aria-label="Rule sections">
      <div className="rule-directory">
        <h3>Game</h3>
        {sections.map(({ id, label, icon: Icon }) => (
          <button key={id} {...itemProps(id)}>
            <Icon />
            <b>{label}</b>
            {selected === id && <ChevronRight />}
          </button>
        ))}
        <h3>
          Stages <span>{rounds.length}</span>
        </h3>
        {stages.map(({ id, label, number, summary }) => (
          <button key={id} {...itemProps(id)}>
            <span className="stage-index">{number}</span>
            <span>
              <b>{label}</b>
              <small>{summary}</small>
            </span>
            {selected === id && <ChevronRight />}
          </button>
        ))}
      </div>
      <select
        className="rule-jump"
        aria-label="Rule section"
        value={selected}
        onChange={(e) => select(e.target.value)}
      >
        <optgroup label="Game">
          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.label}
            </option>
          ))}
        </optgroup>
        <optgroup label="Stages">
          {stages.map((stage) => (
            <option key={stage.id} value={stage.id}>
              {stage.number}. {stage.label}
            </option>
          ))}
        </optgroup>
      </select>
      {!locked && (
        <button
          type="button"
          className="stage-add"
          onClick={add}
          aria-label="Add stage"
        >
          <Plus />
          <span>Add stage</span>
        </button>
      )}
    </aside>
  );
}
