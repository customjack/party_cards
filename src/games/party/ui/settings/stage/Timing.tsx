import type { StageFields } from "../sections";
import { NumberField, Toggle } from "../Fields";
import type { RoundSettings } from "../../../engine/types";

export function Timing({ round, set }: StageFields) {
  return (
    <>
      <section className="rule-group">
        <h3>Timers</h3>
        <div className="rule-fields">
          <NumberField
            label="Answer seconds"
            value={round.answerTimeSeconds}
            min={5}
            onChange={(value) => set("answerTimeSeconds", value)}
          />
          <NumberField
            label="Judge seconds"
            value={round.judgeTimeSeconds}
            min={5}
            onChange={(value) => set("judgeTimeSeconds", value)}
          />
          <NumberField
            label="Result seconds"
            value={round.resultsTimeSeconds}
            min={2}
            onChange={(value) => set("resultsTimeSeconds", value)}
          />
        </div>
        <Toggle
          label="Reveal when everyone submits"
          hint="Turn off to always use the full answer timer."
          checked={round.endAnsweringWhenAllPlayed}
          onChange={(value) => set("endAnsweringWhenAllPlayed", value)}
        />
      </section>
      <section className="rule-group">
        <h3>Reveal</h3>
        <div className="rule-fields">
          <label className="mini-field">
            <span>Reveal style</span>
            <select
              value={round.revealStyle}
              onChange={(event) =>
                set(
                  "revealStyle",
                  event.target.value as RoundSettings["revealStyle"],
                )
              }
            >
              <option value="one-at-a-time">One at a time</option>
              <option value="all-at-once">All at once</option>
            </select>
          </label>
          <NumberField
            label={
              round.revealStyle === "one-at-a-time"
                ? "Seconds per card"
                : "Reveal seconds"
            }
            value={round.revealTimeSeconds}
            min={0.2}
            onChange={(value) => set("revealTimeSeconds", value)}
          />
        </div>
      </section>
    </>
  );
}
