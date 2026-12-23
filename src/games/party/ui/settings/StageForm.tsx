import { useState } from "react";
import { Copy, Trash2 } from "lucide-react";
import type { StageSection, StageFields } from "./sections";

export function StageForm({
  sections,
  round,
  index,
  packs,
  locked,
  onChange,
  onDuplicate,
  onRemove,
}: Omit<StageFields, "set"> & {
  sections: readonly StageSection[];
  index: number;
  locked: boolean;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const [current, select] = useState(sections[0].id);
  const { Panel, label, id } =
    sections.find((section) => section.id === current) ?? sections[0];
  const set: StageFields["set"] = (key, value) =>
    onChange({ ...round, [key]: value });
  return (
    <>
      <div className="rule-title">
        <span className="stage-index">{index + 1}</span>
        <h2>{round.name || "Untitled stage"}</h2>
        {!locked && (
          <div className="stage-tools">
            <button
              type="button"
              aria-label="Duplicate stage"
              title="Duplicate stage"
              onClick={onDuplicate}
            >
              <Copy />
            </button>
            <button
              type="button"
              aria-label="Remove stage"
              title="Remove stage"
              onClick={onRemove}
            >
              <Trash2 />
            </button>
          </div>
        )}
      </div>
      <div className="stage-sections" role="group" aria-label="Stage settings">
        {sections.map((section) => (
          <button
            type="button"
            key={section.id}
            aria-pressed={id === section.id}
            onClick={() => select(section.id)}
          >
            {section.label}
          </button>
        ))}
      </div>
      <fieldset key={id} disabled={locked} aria-label={label}>
        <Panel {...{ round, packs, set, onChange }} />
      </fieldset>
    </>
  );
}
