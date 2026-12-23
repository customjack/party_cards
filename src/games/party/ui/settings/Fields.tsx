import { useState } from "react";
import { type ReactionLimit } from "../../../../engines/cards/party/types";

// Keep unfinished edits local so clearing a field doesn't insert 0 or its minimum.
export function NumberInput({
  value,
  min = 0,
  placeholder,
  allowEmpty = false,
  onChange,
}: {
  value: number | "";
  min?: number;
  placeholder?: string;
  allowEmpty?: boolean;
  onChange: (value: number | "") => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="number"
      min={min}
      placeholder={placeholder}
      value={draft ?? value}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        const next = Number(text);
        if (text !== "" && Number.isFinite(next) && next >= min) onChange(next);
      }}
      onBlur={(event) => {
        const text = event.target.value;
        if (text === "") {
          if (allowEmpty && !event.target.validity.badInput) onChange("");
        } else {
          const next = Number(text);
          if (Number.isFinite(next)) onChange(Math.max(min, next));
        }
        setDraft(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}

export const NumberField = ({
  label,
  value,
  min = 0,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  onChange: (value: number) => void;
}) => (
  <label className="mini-field">
    <span>{label}</span>
    <NumberInput
      min={min}
      value={value}
      onChange={(next) => {
        if (next !== "") onChange(next);
      }}
    />
  </label>
);

export const Toggle = ({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) => (
  <label className="toggle-row">
    <span>
      <b>{label}</b>
      {hint && <small>{hint}</small>}
    </span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
  </label>
);

export const ReactionLimitField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: ReactionLimit;
  onChange: (value: ReactionLimit) => void;
}) => (
  <label className="mini-field">
    <span>
      {label} <small>0 = unlimited</small>
    </span>
    <NumberInput
      min={0}
      value={value === "unlimited" ? 0 : value}
      onChange={(next) => {
        if (next === "") return;
        onChange(next === 0 ? "unlimited" : next);
      }}
    />
  </label>
);
