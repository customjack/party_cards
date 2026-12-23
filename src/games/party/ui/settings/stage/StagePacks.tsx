import type { StageFields } from "../sections";
import { Toggle } from "../Fields";
import { PackSelector } from "../PackSelector";

export function StagePacks({ round, set, packs, onChange }: StageFields) {
  return (
    <>
      <section className="rule-group">
        <h3>Available packs</h3>
        <p>Only packs enabled for the room can be used in a stage.</p>
        <Toggle
          label="Use all enabled room packs"
          checked={round.useAllPacks}
          onChange={(value) => set("useAllPacks", value)}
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
      </section>
    </>
  );
}
