import type { StageFields } from "../sections";
import { NumberField, Toggle } from "../Fields";
import { judgeSelectors } from "../../../engine/rules/judges/judgeSelectors";
import type { RoundSettings } from "../../../engine/types";

export function Judging({ round, set }: StageFields) {
  return (
    <>
      <section className="rule-group">
        <h3>Judge & points</h3>
        <div className="rule-fields">
          <label className="mini-field">
            <span>Judge selection</span>
            <select
              value={round.judgeStrategy}
              onChange={(event) =>
                set(
                  "judgeStrategy",
                  event.target.value as RoundSettings["judgeStrategy"],
                )
              }
            >
              {Object.entries(judgeSelectors).map(([id, selector]) => (
                <option key={id} value={id}>
                  {selector.label}
                </option>
              ))}
            </select>
          </label>
          <NumberField
            label="Points for winner"
            value={round.winnerPoints}
            min={0}
            onChange={(value) => set("winnerPoints", value)}
          />
        </div>
        <Toggle
          label="Allow the judge to submit"
          checked={round.allowJudgeToSubmit}
          onChange={(value) => set("allowJudgeToSubmit", value)}
        />
      </section>
      <section className="rule-group">
        <h3>Attribution</h3>
        <Toggle
          label="Hide authors until the winner is revealed"
          checked={round.anonymousSubmissions}
          onChange={(value) => set("anonymousSubmissions", value)}
        />
      </section>
    </>
  );
}
