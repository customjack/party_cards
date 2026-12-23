import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import {
  REACTIONS,
  type ReactionId,
  type RoundSettings,
} from "../../../../../engines/cards/party/types";
import { ReactionIcon } from "./ReactionIcon";

export function ReactionPicker({
  answer,
  points,
  onChoose,
  onClose,
}: {
  answer: number;
  points: RoundSettings["reactionPoints"];
  onChoose: (reaction: ReactionId) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const scoring = Object.values(points).some((value) => value !== 0);
  return createPortal(
    <dialog
      ref={ref}
      className="reaction-picker"
      aria-label={`React to answer ${answer}`}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="reaction-picker-heading">
        <h2>React to answer {answer}</h2>
        <button
          type="button"
          className="button secondary compact"
          aria-label="Close reactions"
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      <div className="reaction-picker-options">
        {REACTIONS.map((reaction) => {
          const value = points[reaction.id];
          const reward = `${value > 0 ? "+" : ""}${value} ${Math.abs(value) === 1 ? "point" : "points"}`;
          return (
            <button
              type="button"
              key={reaction.id}
              onClick={() => onChoose(reaction.id)}
              aria-label={`${reaction.label}${scoring ? `: ${reward} for this player` : ""}`}
            >
              <ReactionIcon reaction={reaction.id} />
              <span>{reaction.label}</span>
              {scoring && <small>{reward}</small>}
            </button>
          );
        })}
      </div>
    </dialog>,
    document.body,
  );
}
