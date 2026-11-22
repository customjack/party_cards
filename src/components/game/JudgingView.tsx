import { ReactionPicker } from "./ReactionPicker";
import type { GameScreenProps } from "./GameScreenProps";

import { CardImage } from "../CardImage";

import { Lock, SmilePlus } from "lucide-react";
import { useEffect, useState } from "react";
import { REACTIONS, type ReactionId, type WhiteCard } from "../../domain/types";
import { ClientSession, HostSession } from "../../network/session";
import { canReactDuringPhase } from "../../domain/reactionRules";

import { ReactionIcon } from "../../resources/ReactionIcon";

import { BlackCardView } from "./BlackCardView";

export function JudgingView({
  snapshot,
  session,
  isHost,
  screen,
}: GameScreenProps) {
  const { handDensity, changeDensity, game, round, me, judge } = screen;
  const [selectedWinnerId, setSelectedWinnerId] = useState<string | null>(null),
    [reactionMenuTarget, setReactionMenuTarget] = useState<string | null>(null);
  useEffect(() => {
    setReactionMenuTarget(null);
  }, [game.totalHandIndex, me?.id]);
  useEffect(() => {
    setSelectedWinnerId(null);
  }, [game.totalHandIndex, game.judgeId, me?.id, snapshot.phase]);
  const submissions = game.revealOrder
      .map((id) => ({ id, cards: game.submissions[id] }))
      .filter((entry) => entry.cards?.length),
    isJudge = me?.id === game.judgeId,
    showAuthor = snapshot.phase === "results" || !round.anonymousSubmissions,
    myReactions = me ? (game.reactions[me.id] ?? []) : [];
  const selectedWinner = submissions.find(
    (submission) => submission.id === selectedWinnerId,
  );
  const withinReactionLimit = (
    limit: typeof round.maxReactionsPerPlayer,
    count: number,
  ) => limit === "unlimited" || count < limit;
  const react = (targetPlayerId: string, reaction: ReactionId) => {
    if (!me) return;
    isHost
      ? (session as HostSession).react("host", targetPlayerId, reaction)
      : (session as ClientSession).react(targetPlayerId, reaction);
    setReactionMenuTarget(null);
  };
  return (
    <>
      <section className="table-stage">
        <BlackCardView
          imageId={game.blackCard.imageId}
          imageAlt={game.blackCard.imageAlt}
          text={game.blackCard.text}
          pick={game.blackCard.pick}
          judge={judge?.name}
        />
        <span className="eyebrow phase-label">
          {snapshot.phase === "reveal"
            ? "REVEALING ANSWERS"
            : snapshot.phase === "judging"
              ? `${judge?.name ?? "The judge"} IS CHOOSING`
              : "WINNER"}
        </span>
        <label className="hand-density">
          <span>Card size</span>
          <select
            value={handDensity}
            onChange={(event) => changeDensity(event.target.value)}
          >
            <option value="compact">Compact</option>
            <option value="standard">Standard</option>
            <option value="large">Large</option>
          </select>
        </label>
        <div className={`submission-grid density-${handDensity}`}>
          {submissions.map((submission, index) => {
            const reactionCounts = REACTIONS.map((reaction) => ({
              ...reaction,
              count: Object.values(game.reactions)
                .flat()
                .filter(
                  (item) =>
                    item.targetPlayerId === submission.id &&
                    item.reaction === reaction.id,
                ).length,
            })).filter((reaction) => reaction.count);
            const reactionsForCard = myReactions.filter(
              (reaction) => reaction.targetPlayerId === submission.id,
            ).length;
            const canReact =
              canReactDuringPhase(snapshot.phase, round) &&
              me &&
              (!me.spectator || snapshot.settings.allowSpectatorReactions) &&
              submission.id !== me.id &&
              withinReactionLimit(
                round.maxReactionsPerPlayer,
                myReactions.length,
              ) &&
              withinReactionLimit(
                round.maxReactionsPerTarget,
                reactionsForCard,
              );
            return (
              <article
                className={`submission-stack ${game.winnerId === submission.id ? "winner" : ""} ${snapshot.phase === "judging" && isJudge && selectedWinnerId === submission.id ? "winner-selected" : ""}`}
                style={{
                  animationDelay:
                    snapshot.phase === "reveal" &&
                    round.revealStyle === "one-at-a-time"
                      ? `${index * round.revealTimeSeconds}s`
                      : "0s",
                }}
                key={submission.id}
              >
                <div className="submission-choice">
                  <button
                    type="button"
                    className="submission-select-hit"
                    aria-label={`Select answer ${index + 1}`}
                    disabled={snapshot.phase !== "judging" || !isJudge}
                    aria-pressed={
                      snapshot.phase === "judging" && isJudge
                        ? selectedWinnerId === submission.id
                        : undefined
                    }
                    onClick={() =>
                      setSelectedWinnerId((id) =>
                        id === submission.id ? null : submission.id,
                      )
                    }
                  />
                  {submission.cards.map(
                    (card: WhiteCard, cardIndex: number) => (
                      <span
                        className={`white-card ${submission.cards.length > 1 ? "ordered-played-card" : ""}`}
                        key={card.id}
                      >
                        {submission.cards.length > 1 && (
                          <span className="played-order">{cardIndex + 1}</span>
                        )}
                        <CardImage
                          imageId={card.imageId}
                          alt={card.imageAlt || card.text || "Response image"}
                        />
                        {card.text}
                      </span>
                    ),
                  )}
                  {showAuthor && (
                    <b>
                      {snapshot.players.find(
                        (player) => player.id === submission.id,
                      )?.name ?? "Player"}
                    </b>
                  )}
                  {snapshot.phase === "judging" && isJudge && (
                    <em>
                      {selectedWinnerId === submission.id
                        ? "Selected · not locked in"
                        : "Select this answer"}
                    </em>
                  )}
                  {game.winnerId === submission.id && (
                    <strong>
                      +{round.winnerPoints} point
                      {round.winnerPoints === 1 ? "" : "s"}
                    </strong>
                  )}
                </div>
                {canReact && (
                  <>
                    <button
                      className="reaction-trigger"
                      aria-haspopup="dialog"
                      aria-expanded={reactionMenuTarget === submission.id}
                      aria-label="Add reaction"
                      title="Add reaction"
                      onClick={() =>
                        setReactionMenuTarget((target) =>
                          target === submission.id ? null : submission.id,
                        )
                      }
                    >
                      <SmilePlus />
                    </button>
                    {reactionMenuTarget === submission.id && (
                      <ReactionPicker
                        answer={index + 1}
                        points={round.reactionPoints}
                        onChoose={(reaction) => react(submission.id, reaction)}
                        onClose={() => setReactionMenuTarget(null)}
                      />
                    )}
                  </>
                )}
                {reactionCounts.length > 0 && (
                  <div className="reaction-summary">
                    {reactionCounts.map((reaction) => (
                      <span title={reaction.label} key={reaction.id}>
                        <ReactionIcon reaction={reaction.id} />
                        {reaction.count}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
        {snapshot.phase === "reveal" && (
          <p className="wait-message">Read the cards. Judging opens next.</p>
        )}
        {snapshot.phase === "judging" && isJudge && (
          <div className="judge-confirmation">
            <p role="status">
              {selectedWinner
                ? `Answer ${submissions.indexOf(selectedWinner) + 1} selected. Lock it in to award the win.`
                : "Select an answer, then lock in your winner."}
            </p>
            <button
              className="button primary"
              disabled={!selectedWinner}
              onClick={() => {
                if (!selectedWinner) return;
                isHost
                  ? (session as HostSession).chooseWinner(
                      "host",
                      selectedWinner.id,
                    )
                  : (session as ClientSession).chooseWinner(selectedWinner.id);
              }}
            >
              <Lock aria-hidden="true" /> Lock in winner
            </button>
          </div>
        )}
        {snapshot.phase === "judging" && !isJudge && (
          <p className="wait-message">The judge is choosing a winner.</p>
        )}
        {snapshot.phase === "results" && (
          <p className="wait-message">Next hand starts automatically.</p>
        )}
      </section>
    </>
  );
}
