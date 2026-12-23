import { Plus } from "lucide-react";
import { createRound } from "../../engines/cards/party/defaults";
import {
  type CardPack,
  type GameSettings,
  type RoundSettings,
} from "../../engines/cards/party/types";
import { NumberField, Toggle } from "./Fields";
import { StageForm } from "./StageForm";

export function SettingsForm({
  settings,
  packs,
  onChange,
  locked = false,
}: {
  settings: GameSettings;
  packs: CardPack[];
  onChange: (settings: GameSettings) => void;
  locked?: boolean;
}) {
  const set = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) =>
    onChange({ ...settings, [key]: value });
  const setRound = (index: number, round: RoundSettings) =>
    set(
      "rounds",
      settings.rounds.map((item, itemIndex) =>
        itemIndex === index ? round : item,
      ),
    );
  return (
    <fieldset className="rules-fieldset" disabled={locked}>
      <section className="panel general-settings">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ROOM</span>
            <h2>Game settings</h2>
          </div>
        </div>
        <div className="settings-grid">
          <label className="field">
            <span>Settings name</span>
            <input
              value={settings.name}
              onChange={(event) => set("name", event.target.value.slice(0, 60))}
            />
          </label>
          <NumberField
            label="Maximum players"
            value={settings.maxPlayers}
            min={2}
            onChange={(value) => set("maxPlayers", Math.max(2, value))}
          />
          <NumberField
            label="Maximum spectators"
            value={settings.maxSpectators}
            onChange={(value) =>
              set("maxSpectators", Math.max(0, Math.floor(value)))
            }
          />
          <label className="mini-field">
            <span>Win condition</span>
            <select
              value={settings.winCondition.type}
              onChange={(event) => {
                const type = event.target
                  .value as GameSettings["winCondition"]["type"];
                if (type === "all-stages")
                  set("winCondition", { type: "all-stages" });
                else
                  set("winCondition", {
                    type,
                    target:
                      type === "round-count"
                        ? Math.max(
                            1,
                            settings.rounds.reduce(
                              (sum, round) => sum + round.hands,
                              0,
                            ),
                          )
                        : 10,
                  });
              }}
            >
              <option value="all-stages">Complete all stages</option>
              <option value="round-count">Rounds played</option>
              <option value="score-target">First to a score</option>
            </select>
          </label>
          {settings.winCondition.type !== "all-stages" && (
            <NumberField
              label={
                settings.winCondition.type === "round-count"
                  ? "Rounds to play"
                  : "Points to win"
              }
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
          <NumberField
            label="Scoreboard seconds"
            value={settings.scoreboardTimeSeconds}
            min={2}
            onChange={(value) => set("scoreboardTimeSeconds", value)}
          />
          <label className="mini-field">
            <span>When a player cannot join</span>
            <select
              value={settings.fullRoomFallback}
              onChange={(event) =>
                set(
                  "fullRoomFallback",
                  event.target.value as GameSettings["fullRoomFallback"],
                )
              }
            >
              <option value="spectator">Join as spectator</option>
              <option value="reject">Reject connection</option>
            </select>
          </label>
        </div>
        <div className="toggles">
          <Toggle
            label="Allow spectators"
            checked={settings.allowSpectators}
            onChange={(value) => set("allowSpectators", value)}
          />
          <Toggle
            label="Allow spectators to react"
            checked={settings.allowSpectatorReactions}
            onChange={(value) => set("allowSpectatorReactions", value)}
          />
          <Toggle
            label="Allow players to join active games"
            hint="Late players enter at the next hand."
            checked={settings.lateJoin}
            onChange={(value) => set("lateJoin", value)}
          />
          <Toggle
            label="Show scoreboard after every hand"
            hint="Otherwise it appears between stages and at the end."
            checked={settings.showScoreboardAfterEachHand}
            onChange={(value) => set("showScoreboardAfterEachHand", value)}
          />
        </div>
      </section>
      <section className="round-settings">
        <div className="section-heading">
          <div>
            <span className="eyebrow">STRUCTURE</span>
            <h2>
              {settings.rounds.length} stage
              {settings.rounds.length === 1 ? "" : "s"}
            </h2>
          </div>
          <button
            type="button"
            className="button secondary"
            onClick={() =>
              set("rounds", [
                ...settings.rounds,
                createRound(`Stage ${settings.rounds.length + 1}`),
              ])
            }
          >
            <Plus /> Add stage
          </button>
        </div>
        <div className="round-list">
          {settings.rounds.map((round, index) => (
            <StageForm
              key={round.id}
              round={round}
              index={index}
              packs={packs}
              onChange={(value) => setRound(index, value)}
              onDuplicate={() =>
                set("rounds", [
                  ...settings.rounds.slice(0, index + 1),
                  {
                    ...structuredClone(round),
                    id: crypto.randomUUID(),
                    name: `${round.name} copy`,
                  },
                  ...settings.rounds.slice(index + 1),
                ])
              }
              onRemove={() =>
                set(
                  "rounds",
                  settings.rounds.filter((_, itemIndex) => itemIndex !== index),
                )
              }
            />
          ))}
        </div>
      </section>
    </fieldset>
  );
}
