import { useLayoutEffect, useRef } from "react";
import { SlidersHorizontal, RotateCcw, X } from "lucide-react";
import type { CardPack, GameSettings } from "../../engine/types";
import { useCardPresentation } from "../presentation";
import { PresetSelect } from "./PresetSelect";
import type { PackAccess } from "./sections";

export function RulesDialog({
  settings,
  presets,
  packs,
  roomPacks,
  onChange,
  onClose,
}: {
  settings: GameSettings;
  presets: GameSettings[];
  packs: CardPack[];
  roomPacks: PackAccess;
  onChange: (settings: GameSettings) => void;
  onClose: () => void;
}) {
  const { SettingsForm, config, ruleSections } = useCardPresentation();
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const preset = presets.find((item) => item.id === settings.id);
  return (
    <dialog
      className="rules-dialog"
      ref={dialog}
      aria-labelledby="rules-title"
      onCancel={onClose}
    >
      <header className="rules-bar">
        <span className="rules-mark">
          <SlidersHorizontal />
        </span>
        <div>
          <h1 id="rules-title">Game rules</h1>
          <p>Changes apply immediately to this lobby.</p>
        </div>
        <div className="rules-presets">
          <PresetSelect
            items={presets}
            settings={settings}
            onSelect={onChange}
          />
          {preset && (
            <button
              className="rule-icon"
              type="button"
              title="Reset to saved preset"
              aria-label="Reset to saved preset"
              onClick={() => {
                if (
                  confirm(
                    `Reset the rules to “${preset.name}”? Room packs will stay the same.`,
                  )
                )
                  onChange(structuredClone(preset));
              }}
            >
              <RotateCcw />
            </button>
          )}
        </div>
        <button
          className="rule-icon rules-close"
          type="button"
          aria-label="Close game rules"
          onClick={onClose}
        >
          <X />
        </button>
      </header>
      <SettingsForm
        key={settings.id}
        sections={ruleSections}
        stageTemplate={config.defaults.rounds[0]}
        settings={settings}
        packs={packs}
        roomPacks={roomPacks}
        onChange={onChange}
      />
    </dialog>
  );
}
