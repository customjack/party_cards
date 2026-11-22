import { type LobbySnapshot } from "../../domain/types";
import { ClientSession, HostSession } from "../../network/session";

import { useCountdown } from "./useCountdown";

import { useCardDensity } from "./useCardDensity";

export function useGameScreen(
  snapshot: LobbySnapshot,
  session: HostSession | ClientSession,
  isHost: boolean,
) {
  const { handDensity, changeDensity } = useCardDensity();
  const game = snapshot.game!,
    round = snapshot.settings.rounds[game.roundIndex],
    me = snapshot.players.find((player) => player.id === session.localPlayerId),
    judge = snapshot.players.find((player) => player.id === game.judgeId),
    seconds = useCountdown(snapshot);
  const stopGame = () => {
    if (
      isHost &&
      confirm(
        "Stop this game and return everyone to the lobby? Current scores and hands will be cleared. Room settings and players will be kept.",
      )
    )
      (session as HostSession).stopGame();
  };
  const kickPlayer = (playerId: string) => {
    const player = snapshot.players.find((item) => item.id === playerId);
    if (
      isHost &&
      player &&
      !player.isHost &&
      confirm(`Remove “${player.name}” from the game?`)
    )
      (session as HostSession).kickPlayer(playerId);
  };

  return {
    handDensity,
    changeDensity,
    game,
    round,
    me,
    judge,
    seconds,
    stopGame,
    kickPlayer,
  };
}
