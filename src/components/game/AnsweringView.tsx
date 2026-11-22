import type { GameScreenProps } from "./GameScreenProps";

import { CardImage } from "../CardImage";

import { Crown, Lock, Trash2, Unlock } from "lucide-react";
import { useEffect, useState } from "react";

import { ClientSession, HostSession } from "../../network/session";

import { CardGameEngine } from "../../domain/gameEngine";

import { PlayerProgress } from "./PlayerProgress";
import { BlackCardView } from "./BlackCardView";

export function AnsweringView({
  snapshot,
  session,
  isHost,
  screen,
}: GameScreenProps) {
  const { handDensity, changeDensity, game, round, me, judge } = screen;
  const [discardMode, setDiscardMode] = useState(false),
    [selected, setSelected] = useState<string[]>([]),
    [blankAnswers, setBlankAnswers] = useState<Record<string, string>>({});
  useEffect(() => {
    setDiscardMode(false);
    setSelected([]);
    setBlankAnswers({});
  }, [game.totalHandIndex, me?.id]);
  const eligible =
      !me?.spectator && (round.allowJudgeToSubmit || me?.id !== game.judgeId),
    locked = Boolean(me && game.lockedPlayerIds.includes(me.id)),
    hand = me ? (game.hands[me.id] ?? []) : [];
  const remainingDiscards = me
    ? CardGameEngine.remainingDiscards(game, round, me.id)
    : 0;
  const selectionLimit = discardMode
    ? Math.min(
        remainingDiscards,
        Math.max(0, hand.length - game.blackCard.pick),
      )
    : game.blackCard.pick;
  const toggleCard = (cardId: string) =>
    setSelected((items) =>
      selectionLimit === 0
        ? []
        : items.includes(cardId)
          ? items.filter((id) => id !== cardId)
          : items.length < selectionLimit
            ? [...items, cardId]
            : [...items.slice(1), cardId],
    );
  const selectedBlanksAreReady = selected.every((id) => {
    const card = hand.find((item) => item.id === id);
    return !card?.blank || Boolean(blankAnswers[id]?.trim());
  });
  return (
    <>
      <PlayerProgress snapshot={snapshot} />
      <section className="table-stage">
        <BlackCardView
          imageId={game.blackCard.imageId}
          imageAlt={game.blackCard.imageAlt}
          text={game.blackCard.text}
          pick={game.blackCard.pick}
          judge={judge?.name}
        />
        {me && !me.spectator ? (
          <>
            <div className="hand-heading">
              <div>
                <span className="eyebrow">YOUR HAND</span>
                <h2>
                  {locked
                    ? "Cards locked in"
                    : discardMode
                      ? "Choose cards to discard"
                      : eligible
                        ? `Choose ${game.blackCard.pick}`
                        : "You’re the Card Judge"}
                </h2>
              </div>
              {!locked && (
                <button
                  className="button secondary"
                  disabled={
                    !discardMode &&
                    (remainingDiscards === 0 ||
                      hand.length <= game.blackCard.pick)
                  }
                  onClick={() => {
                    setDiscardMode(!discardMode);
                    setSelected([]);
                  }}
                >
                  <Trash2 /> {discardMode ? "Cancel discard" : "Discard cards"}
                </button>
              )}
              {locked && (
                <button
                  className="button secondary"
                  onClick={() =>
                    isHost
                      ? (session as HostSession).unlockCards("host")
                      : (session as ClientSession).unlockCards()
                  }
                >
                  <Unlock /> Edit again
                </button>
              )}
            </div>
            <p className="discard-help">
              {remainingDiscards} discard{remainingDiscards === 1 ? "" : "s"}{" "}
              left this turn
              {round.maxDiscardsPerStage !== "unlimited" &&
                ` · ${Math.max(0, round.maxDiscardsPerStage - (game.discardsThisStage[me.id] ?? 0))} left this stage`}
              . Replacements arrive next hand. Keep at least{" "}
              {game.blackCard.pick} card{game.blackCard.pick === 1 ? "" : "s"}.
            </p>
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
            <div
              className={`card-hand density-${handDensity} ${locked ? "locked" : ""}`}
            >
              {hand.map((card) =>
                (() => {
                  const submitted = (game.submissions[me!.id] ?? []).map(
                    (item) => item.id,
                  );
                  const order = (locked ? submitted : selected).indexOf(
                    card.id,
                  );
                  if (card.blank) {
                    const submittedText = game.submissions[me!.id]?.find(
                      (item) => item.id === card.id,
                    )?.text;
                    return (
                      <div
                        className={`white-card blank-white-card ${order >= 0 ? "selected" : ""}`}
                        key={card.id}
                      >
                        {order >= 0 && game.blackCard.pick > 1 && (
                          <span className="selection-order">{order + 1}</span>
                        )}
                        <small>BLANK CARD</small>
                        <textarea
                          aria-label="Custom blank-card response"
                          disabled={locked || discardMode || !eligible}
                          maxLength={180}
                          placeholder="Write anything…"
                          value={submittedText ?? blankAnswers[card.id] ?? ""}
                          onChange={(event) =>
                            setBlankAnswers((answers) => ({
                              ...answers,
                              [card.id]: event.target.value,
                            }))
                          }
                        />
                        {!locked && (
                          <button
                            className="blank-card-select"
                            disabled={!eligible && !discardMode}
                            onClick={() => toggleCard(card.id)}
                          >
                            {order >= 0
                              ? "Deselect card"
                              : discardMode
                                ? "Discard this card"
                                : "Use this card"}
                          </button>
                        )}
                      </div>
                    );
                  }
                  return (
                    <div
                      className={`white-card ${order >= 0 ? "selected" : ""}`}
                      key={card.id}
                    >
                      <button
                        type="button"
                        className="card-select-hit"
                        aria-label={`${discardMode ? "Discard" : "Select"} ${card.text || card.imageAlt || "image card"}`}
                        aria-pressed={order >= 0}
                        disabled={locked || (!eligible && !discardMode)}
                        onClick={() => toggleCard(card.id)}
                      />
                      <CardImage
                        imageId={card.imageId}
                        alt={card.imageAlt || card.text || "Response image"}
                      />
                      {order >= 0 && game.blackCard.pick > 1 && (
                        <span className="selection-order">{order + 1}</span>
                      )}
                      {card.text}
                    </div>
                  );
                })(),
              )}
            </div>
            {!locked && discardMode && (
              <button
                className="button secondary big"
                disabled={
                  selected.length === 0 || selected.length > selectionLimit
                }
                onClick={() => {
                  isHost
                    ? (session as HostSession).discardCards("host", selected)
                    : (session as ClientSession).discardCards(selected);
                  setSelected([]);
                  setDiscardMode(false);
                }}
              >
                <Trash2 /> Discard {selected.length} card
                {selected.length === 1 ? "" : "s"}
              </button>
            )}
            {!locked && !discardMode && eligible && (
              <button
                className="button primary big"
                disabled={
                  selected.length !== game.blackCard.pick ||
                  !selectedBlanksAreReady
                }
                onClick={() =>
                  isHost
                    ? (session as HostSession).submitCards(
                        "host",
                        selected,
                        blankAnswers,
                      )
                    : (session as ClientSession).submitCards(
                        selected,
                        blankAnswers,
                      )
                }
              >
                <Lock /> Play {game.blackCard.pick} card
                {game.blackCard.pick === 1 ? "" : "s"}
              </button>
            )}
          </>
        ) : (
          <div className="judge-wait">
            <Crown />
            <h2>
              {me?.spectator ? "You’re spectating" : "You’re the Card Judge"}
            </h2>
            <p>Everyone else is choosing cards.</p>
          </div>
        )}
      </section>
    </>
  );
}
