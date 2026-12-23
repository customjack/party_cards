import type { LobbySnapshot } from "../../engines/cards/party/types";
export function projectSnapshot(
  state: LobbySnapshot,
  playerId: string,
): LobbySnapshot {
  const snapshot = structuredClone(state);
  snapshot.serverTime = Date.now();
  if (snapshot.game) {
    // Only the host's engine needs deck/discard contents; clients request visible images.
    snapshot.game.whiteDeck = [];
    snapshot.game.blackDeck = [];
    snapshot.game.whiteDiscard = [];
    snapshot.game.blackDiscard = [];
    snapshot.game.allowedWhiteCardIds = [];
    snapshot.game.hands = Object.fromEntries(
      Object.entries(snapshot.game.hands).map(([id, cards]) => [
        id,
        id === playerId ? cards : [],
      ]),
    );
    if (snapshot.phase === "answering")
      snapshot.game.submissions =
        playerId === "host"
          ? snapshot.game.submissions
          : Object.fromEntries(
              Object.entries(snapshot.game.submissions).filter(
                ([id]) => id === playerId,
              ),
            );
  }
  return snapshot;
}
