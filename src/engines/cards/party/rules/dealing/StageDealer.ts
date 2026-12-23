import type { Player } from "../../../../../shared/players";
import type {
  BlackCard,
  WhiteCard,
  CardPack,
  GameRuntime,
  RoundSettings,
} from "../../types";
import type { CardPool } from "../../packs/CardPool";
import { PromptPool } from "../../packs/pools/PromptPool";
import { ResponsePool } from "../../packs/pools/ResponsePool";
import { PartyDecks } from "./PartyDecks";

export class StageDealer {
  private readonly prompts: CardPool<BlackCard>;
  private readonly responses: CardPool<WhiteCard>;
  constructor(
    prompts: CardPool<BlackCard> = new PromptPool(),
    responses: CardPool<WhiteCard> = new ResponsePool(),
  ) {
    this.prompts = prompts;
    this.responses = responses;
  }
  create(
    round: RoundSettings,
    players: Player[],
    packs: CardPack[],
    continuation?: { previous: GameRuntime; roundIndex: number },
  ): GameRuntime {
    const previousGame = continuation?.previous,
      roundIndex = continuation?.roundIndex ?? 0,
      totalHandIndex = previousGame ? previousGame.totalHandIndex + 1 : 0,
      cycleIndex =
        (previousGame?.cycleIndex ?? 0) +
        (previousGame && roundIndex === 0 ? 1 : 0),
      previousScores = previousGame?.scores ?? {},
      previousReactionTotals = previousGame?.reactionTotals ?? {},
      previousScoreHistory = previousGame?.scoreHistory ?? [];
    const active = players.filter((player) => !player.spectator),
      allowedPacks = packs.filter(
        (pack) => round.useAllPacks || round.packIds.includes(pack.id),
      ),
      cards = PartyDecks.deal(
        this.prompts.collect(allowedPacks),
        this.responses.collect(allowedPacks),
        players,
        round,
        previousGame,
      ),
      game: GameRuntime = {
        scoreHistory: structuredClone(previousScoreHistory),
        cycleIndex,

        roundIndex,
        handIndex: 0,
        totalHandIndex,
        judgeId:
          active[totalHandIndex % Math.max(1, active.length)]?.id ?? "host",
        ...cards,
        submissions: {},
        lockedPlayerIds: [],
        discardsThisTurn: {},
        discardsThisStage: {},
        revealOrder: [],
        scores: {
          ...previousScores,
          ...Object.fromEntries(
            active.map((player) => [player.id, previousScores[player.id] ?? 0]),
          ),
        },
        reactions: {},
        reactionTotals: {
          ...structuredClone(previousReactionTotals),
          ...Object.fromEntries(
            active.map((player) => [
              player.id,
              structuredClone(previousReactionTotals[player.id] ?? {}),
            ]),
          ),
        },
      };
    const decks = new PartyDecks(game);
    active.forEach((player) => {
      decks.refill(player.id, round.handSize);
    });
    if (!game.scoreHistory.length)
      game.scoreHistory.push({
        turn: totalHandIndex,
        cycleIndex,
        roundIndex,
        roundStartTurn: totalHandIndex + 1,
        scores: { ...game.scores },
        names: Object.fromEntries(players.map((p) => [p.id, p.name])),
      });
    return game;
  }

  prepareNextHand(game: GameRuntime, round: RoundSettings, players: Player[]) {
    const previousJudge = game.judgeId,
      previousWinner = game.winnerId,
      active = players.filter((player) => !player.spectator),
      ids = active.map((player) => player.id);
    const decks = new PartyDecks(game);
    decks.replacePlayedCards();
    game.handIndex += 1;
    game.totalHandIndex += 1;
    if (
      round.judgeStrategy === "previous-winner" &&
      previousWinner &&
      ids.includes(previousWinner)
    )
      game.judgeId = previousWinner;
    else if (round.judgeStrategy === "random") {
      const choices = ids.filter((id) => id !== previousJudge);
      game.judgeId =
        choices[Math.floor(Math.random() * choices.length)] ?? ids[0] ?? "host";
    } else {
      const index = Math.max(0, ids.indexOf(previousJudge));
      game.judgeId = ids[(index + 1) % Math.max(1, ids.length)] ?? "host";
    }

    game.submissions = {};
    game.lockedPlayerIds = [];
    game.revealOrder = [];
    game.winnerId = undefined;
    game.reactions = {};
    game.discardsThisTurn = {};
    active.forEach((player) => {
      game.scores[player.id] ??= 0;
      game.reactionTotals[player.id] ??= {};
      decks.refill(player.id, round.handSize);
    });
  }
}
