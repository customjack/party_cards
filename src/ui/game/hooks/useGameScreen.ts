import type { CardPresentation } from "../../engines/cardPresentations";
import { type LobbySnapshot } from "../../../engines/cards/party/types";
import type { GameSession } from "../../../network/session";
import { useCountdown } from "./useCountdown";
import { useCardDensity } from "./useCardDensity";

export function useGameScreen(
  snapshot: LobbySnapshot,
  session: GameSession<LobbySnapshot>,
  presentation: CardPresentation,
) {
  const { handDensity, changeDensity } = useCardDensity();
  const turn = presentation.turnFor(snapshot, session.localPlayerId);
  const { game, round, me, judge } = turn;
  const seconds = useCountdown(snapshot);
  const admin = session.admin;
  const stopGame = () => {
    if (
      admin &&
      confirm(
        "Stop this game and return everyone to the lobby? Current scores and hands will be cleared. Room settings and players will be kept.",
      )
    )
      admin.stopGame();
  };
  const kickPlayer = (playerId: string) => {
    const player = snapshot.players.find((item) => item.id === playerId);
    if (
      admin &&
      player &&
      !player.isHost &&
      confirm(`Remove “${player.name}” from the game?`)
    )
      admin.kickPlayer(playerId);
  };

  return {
    turn,
    handDensity,
    changeDensity,
    game,
    round,
    me,
    judge,
    seconds,
    admin,
    stopGame,
    kickPlayer,
  };
}
