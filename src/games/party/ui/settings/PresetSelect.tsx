import type { GameSettings } from "../../engine/types";
export function PresetSelect({
  items,
  settings,
  onSelect,
}: {
  items: GameSettings[];
  settings: GameSettings;
  onSelect: (item: GameSettings) => void;
}) {
  const saved = items.some((item) => item.id === settings.id);
  return (
    <label className="preset-select">
      <span>Preset</span>
      <select
        aria-label="Preset"
        value={settings.id}
        onChange={(e) => {
          const item = items.find((item) => item.id === e.target.value);
          if (item) onSelect(structuredClone(item));
        }}
      >
        {!saved && (
          <option value={settings.id}>
            {settings.name || "New preset"} · Unsaved
          </option>
        )}
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name} · {item.rounds.length}{" "}
            {item.rounds.length === 1 ? "stage" : "stages"}
          </option>
        ))}
      </select>
    </label>
  );
}
