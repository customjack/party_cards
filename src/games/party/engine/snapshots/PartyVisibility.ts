import type { GameRuntime, LobbySnapshot } from "../types";

export class PartyVisibility {
  private readonly state: LobbySnapshot;
  constructor(state: LobbySnapshot) {
    this.state = state;
  }

  private submissions(game: GameRuntime, playerId: string) {
    if (this.state.phase !== "answering" || playerId === "host")
      return game.submissions;
    return Object.fromEntries(
      Object.entries(game.submissions).filter(([id]) => id === playerId),
    );
  }

  visibleCards(playerId: string) {
    const game = this.state.game;
    if (!game) return [];
    return [
      game.blackCard,
      ...(game.hands[playerId] ?? []),
      ...Object.values(this.submissions(game, playerId)).flat(),
    ];
  }

  snapshotFor(playerId: string): LobbySnapshot {
    const { game } = this.state;
    const snapshot = { ...this.state, serverTime: Date.now() };
    if (game) {
      // Filter before cloning so each broadcast skips the private decks and other hands.
      snapshot.game = {
        ...game,
        whiteDeck: [],
        blackDeck: [],
        whiteDiscard: [],
        blackDiscard: [],
        allowedWhiteCardIds: [],
        hands: Object.fromEntries(
          Object.entries(game.hands).map(([id, cards]) => [
            id,
            id === playerId ? cards : [],
          ]),
        ),
        submissions: this.submissions(game, playerId),
      };
    }
    return structuredClone(snapshot);
  }
}
