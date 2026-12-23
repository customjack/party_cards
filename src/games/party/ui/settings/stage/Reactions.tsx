import type { StageFields } from "../sections";
import { Toggle, NumberField, ReactionLimitField } from "../Fields";
import { REACTIONS } from "../../../engine/types";
import { ReactionIcon } from "../../game/reactions/ReactionIcon";

export function Reactions({ round, set }: StageFields) {
  return (
    <>
      <section className="rule-group">
        <h3>Reaction limits</h3>
        <p>Limits reset each hand.</p>
        <div className="rule-fields">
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
        <Toggle
          label="Allow reactions after the winner is revealed"
          hint="By default, players can react during reveal and judging."
          checked={round.allowReactionsAfterReveal}
          onChange={(value) => set("allowReactionsAfterReveal", value)}
        />
      </section>
      <section className="rule-group">
        <h3>Points per reaction</h3>
        <p>
          Set all values to zero to count reactions without changing scores.
        </p>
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
      </section>
    </>
  );
}
