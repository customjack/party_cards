import { Deck } from "../../../../../engines/cards/Deck";
import { Hand } from "../../../../../engines/cards/Hand";
import type { Player } from "../../../../../shared/players";
import type {
  RoundSettings,
  CardState,
  BlackCard,
  WhiteCard,
  GameRuntime,
} from "../../types";

export class PartyDecks {
  readonly responses: Deck<WhiteCard>;
  readonly prompts: Deck<BlackCard>;
  private readonly game: GameRuntime;
  constructor(state: GameRuntime) {
    this.game = state;
    this.prompts = new Deck(state.blackDeck, state.blackDiscard);
    this.responses = new Deck(state.whiteDeck, state.whiteDiscard, (card) =>
      state.allowedWhiteCardIds.includes(card.id),
    );
  }
  static deal(
    prompts: BlackCard[],
    responses: WhiteCard[],
    players: Player[],
    round: RoundSettings,
    previous?: GameRuntime,
  ): CardState {
    const hands: CardState["hands"] = {};
    const retained = new Set<string>();
    for (const player of players) {
      const id = player.id;
      if (previous && round.keepHandFromPreviousStage) {
        const played = new Set(
          previous.submissions[id]?.map((card) => card.id),
        );
        const kept = (previous.hands[id] ?? []).filter(
          (card) => !played.has(card.id),
        );
        hands[id] = structuredClone(kept);
        for (const card of kept) retained.add(card.id);
      } else if (!player.spectator) hands[id] = [];
    }
    const allowed = responses.filter(
      (card) => round.allowBlankCards || !card.blank,
    );
    const blackDeck = Deck.shuffled(prompts);
    return {
      hands,
      blackDeck,
      blackCard: blackDeck.pop() ?? this.fallbackPrompt(),
      allowedWhiteCardIds: allowed.map((card) => card.id),
      whiteDeck: Deck.shuffled(
        allowed.filter((card) => !retained.has(card.id)),
      ),
      whiteDiscard: [],
      blackDiscard: [],
    };
  }

  private static fallbackPrompt(): BlackCard {
    return { id: crypto.randomUUID(), text: "The answer is ____.", pick: 1 };
  }
  refill(playerId: string, size: number) {
    const game = this.game;
    new Hand((game.hands[playerId] ??= [])).refill(
      this.responses,
      Math.max(size, game.blackCard.pick),
    );
  }
  replacePlayedCards() {
    const game = this.game;
    for (const [playerId, cards] of Object.entries(game.submissions)) {
      new Hand(game.hands[playerId] ?? []).discard(
        cards.map((card) => card.id),
        this.responses,
      );
    }

    this.prompts.discard([game.blackCard]);
    game.blackCard = this.prompts.draw() ?? PartyDecks.fallbackPrompt();
  }
}
