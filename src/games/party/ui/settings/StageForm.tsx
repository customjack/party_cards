import { useState } from "react";
import { Copy, Trash2 } from "lucide-react";
import { stageSections, type StageFields } from "./sections";

export function StageForm({
  round,
  index,
  packs,
  locked,
  onChange,
  onDuplicate,
  onRemove,
}: Omit<StageFields, "set"> & {
  index: number;
  locked: boolean;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const [current, select] = useState(stageSections[0].id);
  const { Panel, label } =
    stageSections.find((section) => section.id === current) ?? stageSections[0];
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
        {stageSections.map((section) => (
          <button
            type="button"
            key={section.id}
            aria-pressed={current === section.id}
            onClick={() => select(section.id)}
          >
            {section.label}
          </button>
        ))}
      </div>
      <fieldset key={current} disabled={locked} aria-label={label}>
        <Panel {...{ round, packs, set, onChange }} />
      </fieldset>
    </>
  );
}
