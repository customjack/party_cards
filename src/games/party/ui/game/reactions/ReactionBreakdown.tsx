import {
  REACTIONS,
  type ReactionId,
} from "../../../../../engines/cards/party/types";
import { ReactionIcon } from "./ReactionIcon";

export function ReactionBreakdown({
  totals = {},
}: {
  totals?: Partial<Record<ReactionId, number>>;
}) {
  const reactions = REACTIONS.filter((reaction) => totals[reaction.id]);
  return (
    <div className="final-reactions" aria-label="Reactions received">
      {reactions.length ? (
        reactions.map((reaction) => (
          <span title={reaction.label} key={reaction.id}>
            <ReactionIcon reaction={reaction.id} />
            <b>{totals[reaction.id]}</b>
          </span>
        ))
      ) : (
        <small>No reactions</small>
      )}
    </div>
  );
}
