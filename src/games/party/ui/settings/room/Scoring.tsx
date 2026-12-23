import type { RoomFields } from "../sections";
import { NumberField, Toggle } from "../Fields";
import {
  selectWinCondition,
  winConditions,
} from "../../../engine/rules/win/winCondition";

export function Scoring({ settings, set }: RoomFields) {
  return (
    <>
      <section className="rule-group">
        <h3>Winning the game</h3>
        <div className="rule-fields">
          <label className="mini-field">
            <span>Win condition</span>
            <select
              value={settings.winCondition.type}
              onChange={(event) =>
                set(
                  "winCondition",
                  selectWinCondition(event.target.value, settings.rounds),
                )
              }
            >
              {Object.entries(winConditions).map(([type, option]) => (
                <option key={type} value={type}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          {settings.winCondition.type !== "all-stages" && (
            <NumberField
              label={winConditions[settings.winCondition.type].targetLabel}
              value={settings.winCondition.target}
              min={1}
              onChange={(value) => {
                const type = settings.winCondition.type;
                if (type === "all-stages") return;
                set("winCondition", {
                  type,
                  target: Math.max(1, Math.floor(value || 1)),
                });
              }}
            />
          )}
        </div>
      </section>
      <section className="rule-group">
        <h3>Scoreboard</h3>
        <Toggle
          label="Show scoreboard after every hand"
          hint="Otherwise it appears between stages and at the end."
          checked={settings.showScoreboardAfterEachHand}
          onChange={(value) => set("showScoreboardAfterEachHand", value)}
        />
        <div className="rule-fields">
          <NumberField
            label="Scoreboard seconds"
            value={settings.scoreboardTimeSeconds}
            min={2}
            onChange={(value) => set("scoreboardTimeSeconds", value)}
          />
        </div>
      </section>
    </>
  );
}
