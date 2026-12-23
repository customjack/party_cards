import type { StageFields } from "../sections";
import { NumberField, NumberInput, Toggle } from "../Fields";

export function Cards({ round, set }: StageFields) {
  return (
    <>
      <section className="rule-group">
        <h3>Hand size & play</h3>
        <div className="rule-fields hand-fields">
          <label className="field">
            <span>Stage name</span>
            <input
              value={round.name}
              onChange={(event) => set("name", event.target.value.slice(0, 60))}
            />
          </label>
          <NumberField
            label="Hands to play"
            value={round.hands}
            min={1}
            onChange={(value) => set("hands", Math.max(1, value))}
          />
          <NumberField
            label="Cards in each hand"
            value={round.handSize}
            min={2}
            onChange={(value) => set("handSize", Math.max(2, value))}
          />
        </div>
        <Toggle
          label="Keep hand from previous stage"
          hint="Refill from this stage’s packs, even when stages repeat."
          checked={round.keepHandFromPreviousStage}
          onChange={(value) => set("keepHandFromPreviousStage", value)}
        />
        <Toggle
          label="Include blank response cards"
          hint="Players can type a custom response when they draw one."
          checked={round.allowBlankCards}
          onChange={(value) => set("allowBlankCards", value)}
        />
      </section>
      <section className="rule-group">
        <h3>Discards per player</h3>
        <p>
          Set a limit to zero to disable discards. Replacements arrive next
          hand.
        </p>
        <div className="rule-fields">
          <NumberField
            label="Per hand"
            value={round.maxDiscardsPerTurn}
            onChange={(value) =>
              set("maxDiscardsPerTurn", Math.max(0, Math.floor(value)))
            }
          />
          <label className="mini-field">
            <span>Per stage</span>
            <NumberInput
              min={0}
              allowEmpty
              placeholder="Unlimited"
              value={
                round.maxDiscardsPerStage === "unlimited"
                  ? ""
                  : round.maxDiscardsPerStage
              }
              onChange={(next) =>
                set(
                  "maxDiscardsPerStage",
                  next === "" ? "unlimited" : Math.max(0, Math.floor(next)),
                )
              }
            />
            <small>Leave empty for unlimited.</small>
          </label>
        </div>
      </section>
    </>
  );
}
