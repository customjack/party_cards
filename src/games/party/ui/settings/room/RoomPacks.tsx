import type { RoomFields } from "../sections";
import { PackSelector } from "../PackSelector";

export function RoomPacks({ roomPacks }: RoomFields) {
  if (!roomPacks) return null;
  return (
    <section className="rule-group">
      <h3>Enabled decks</h3>
      <p>
        Choose the decks available to every stage. Use a stage’s Packs section
        to narrow its selection.
      </p>
      <PackSelector {...roomPacks} />
      {!roomPacks.selectedIds.length && (
        <p className="validation warning" role="status">
          Select at least one pack before starting.
        </p>
      )}
    </section>
  );
}
