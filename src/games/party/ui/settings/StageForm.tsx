import { judgeSelectors } from "../../../../engines/cards/party/rules/judges/judgeSelectors";
import { Copy, Trash2 } from "lucide-react";
import {
  REACTIONS,
  type CardPack,
  type RoundSettings,
} from "../../../../engines/cards/party/types";
import { PackSelector } from "./PackSelector";
import { ReactionIcon } from "../game/reactions/ReactionIcon";
import { NumberField, NumberInput, Toggle, ReactionLimitField } from "./Fields";

export function StageForm({
  round,
  index,
  packs,
  onChange,
  onDuplicate,
  onRemove,
}: {
  round: RoundSettings;
  index: number;
  packs: CardPack[];
  onChange: (round: RoundSettings) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const set = <K extends keyof RoundSettings>(
    key: K,
    value: RoundSettings[K],
  ) => onChange({ ...round, [key]: value });
  return (
    <details className="round-card" open={index === 0}>
      <summary>
        <span className="round-number">{index + 1}</span>
        <div>
          <b>{round.name}</b>
          <small>
            {round.hands} hands · {round.handSize} cards · {round.judgeStrategy}
          </small>
        </div>
        <span className="round-actions">
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              onDuplicate();
            }}
          >
            <Copy />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              onRemove();
            }}
          >
            <Trash2 />
          </button>
        </span>
      </summary>
      <div className="round-body">
        <label className="field">
          <span>Stage name</span>
          <input
            value={round.name}
            onChange={(event) => set("name", event.target.value.slice(0, 60))}
          />
        </label>
        <details className="settings-subsection" open>
          <summary>Cards &amp; judging</summary>
          <div className="settings-grid">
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
            <NumberField
              label="Discards per player per turn (0 = disabled)"
              value={round.maxDiscardsPerTurn}
              onChange={(value) =>
                set("maxDiscardsPerTurn", Math.max(0, Math.floor(value)))
              }
            />
            <label className="mini-field">
              <span>Discards per player per stage</span>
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
              <small>
                Leave empty for unlimited. Discarded cards refill next hand.
              </small>
            </label>
            <NumberField
              label="Points for winner"
              value={round.winnerPoints}
              min={0}
              onChange={(value) => set("winnerPoints", value)}
            />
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
          </div>
          <div className="toggles">
            <Toggle
              label="Keep hand from previous stage"
              hint="Keep unplayed cards and top up from this stage’s pack pool. Also applies when stages cycle."
              checked={round.keepHandFromPreviousStage}
              onChange={(value) => set("keepHandFromPreviousStage", value)}
            />
            <Toggle
              label="Hide authors until result"
              checked={round.anonymousSubmissions}
              onChange={(value) => set("anonymousSubmissions", value)}
            />
            <Toggle
              label="Allow the judge to submit"
              checked={round.allowJudgeToSubmit}
              onChange={(value) => set("allowJudgeToSubmit", value)}
            />
            <Toggle
              label="Include blank response cards"
              hint="Players can type a custom response when they draw one."
              checked={round.allowBlankCards}
              onChange={(value) => set("allowBlankCards", value)}
            />
            <Toggle
              label="Reveal when everyone submits"
              hint="Turn off to always use the full answer timer."
              checked={round.endAnsweringWhenAllPlayed}
              onChange={(value) => set("endAnsweringWhenAllPlayed", value)}
            />
          </div>
        </details>
        <details className="settings-subsection">
          <summary>Reaction scoring</summary>
          <Toggle
            label="Allow reactions after the winner is revealed"
            hint="Reactions stay open while cards are revealed and the judge chooses. Turn on to also allow reactions during results."
            checked={round.allowReactionsAfterReveal}
            onChange={(value) => set("allowReactionsAfterReveal", value)}
          />
          <p>
            Reactions are always counted. Limits reset for every hand; leave
            point values at zero for cosmetic reactions only.
          </p>
          <div className="settings-grid">
            <ReactionLimitField
              label="Total reactions per player"
              value={round.maxReactionsPerPlayer}
              onChange={(value) => set("maxReactionsPerPlayer", value)}
            />
            <ReactionLimitField
              label="Reactions per card"
              value={round.maxReactionsPerTarget}
              onChange={(value) => set("maxReactionsPerTarget", value)}
            />
          </div>
          <div className="reaction-settings-grid">
            {REACTIONS.map((reaction) => (
              <div className="reaction-setting" key={reaction.id}>
                <ReactionIcon reaction={reaction.id} />
                <NumberField
                  label={reaction.label}
                  value={round.reactionPoints[reaction.id]}
                  min={-999}
                  onChange={(points) =>
                    set("reactionPoints", {
                      ...round.reactionPoints,
                      [reaction.id]: points,
                    })
                  }
                />
              </div>
            ))}
          </div>
        </details>
        <details className="settings-subsection">
          <summary>Timing &amp; reveal</summary>
          <div className="settings-grid">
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
        </details>
        <details className="settings-subsection">
          <summary>Pack pool</summary>
          <Toggle
            label="Use all enabled room packs"
            checked={round.useAllPacks}
            onChange={(value) => onChange({ ...round, useAllPacks: value })}
          />
          <PackSelector
            packs={packs}
            selectedIds={
              round.useAllPacks ? packs.map((pack) => pack.id) : round.packIds
            }
            onChange={(packIds) =>
              onChange({ ...round, useAllPacks: false, packIds })
            }
          />
        </details>
      </div>
    </details>
  );
}
