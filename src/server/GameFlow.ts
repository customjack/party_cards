import { partyConfig } from "../engines/cards/party/config/partyConfig";
import { GameClock } from "../engines/clock/GameClock";
import { PartyCardRules } from "../engines/cards/party/PartyCardRules";
import { recordScores } from "../engines/cards/party/rules/scoreHistory";
import {
  isGameComplete,
  nextStageIndex,
} from "../engines/cards/party/winCondition";
import type { CardPack, LobbySnapshot } from "../engines/cards/party/types";

export class GameFlow {
  private readonly clock: GameClock;
  private readonly state: LobbySnapshot;
  private readonly packs: CardPack[];
  private readonly broadcast: () => void;

  constructor(state: LobbySnapshot, packs: CardPack[], broadcast: () => void) {
    this.state = state;
    this.clock = new GameClock(state);
    this.packs = packs;
    this.broadcast = broadcast;
  }

  start() {
    if (this.state.phase !== "lobby" || !this.state.settings.rounds.length)
      return;
    const round = this.state.settings.rounds[0],
      packs = this.activePacks();
    if (
      !this.state.players.some((player) => !player.spectator) ||
      partyConfig
        .validate(
          this.state.settings,
          this.state.players.filter((player) => !player.spectator).length,
          packs,
        )
        .some((issue) => issue.level === "error")
    )
      return;
    this.state.game = PartyCardRules.createStage(
      round,
      this.state.players,
      packs,
    );
    this.state.phase = "answering";
    this.clock.start(round.answerTimeSeconds);
    this.broadcast();
  }
  playAgain() {
    if (this.state.phase !== "finished") return;
    this.stopGame();
  }
  stopGame() {
    if (this.state.phase === "lobby") return;
    this.activateWaitingPlayers();
    this.state.game = undefined;
    this.state.phase = "lobby";
    this.clock.clear();
    this.broadcast();
  }
  pauseTimer() {
    if (this.clock.pause()) this.broadcast();
  }
  resumeTimer() {
    if (this.clock.resume()) this.broadcast();
  }
  addTime(seconds = 30) {
    if (this.clock.extend(seconds)) this.broadcast();
  }
  setPlayerScore(playerId: string, score: number) {
    const game = this.state.game;
    if (
      !game ||
      !Number.isFinite(score) ||
      Math.abs(score) > Number.MAX_SAFE_INTEGER ||
      !Object.hasOwn(game.scores, playerId)
    )
      return false;
    game.scores[playerId] = score;
    if (["scoreboard", "finished"].includes(this.state.phase))
      recordScores(game, this.state.players);
    this.broadcast();
    return true;
  }
  advancePhase() {
    if (!this.state.game) return;
    if (this.state.phase === "answering") this.beginReveal();
    else if (this.state.phase === "reveal") this.beginJudging();
    else if (this.state.phase === "judging") this.chooseRandomWinner();
    else if (this.state.phase === "results") this.advance();
    else if (this.state.phase === "scoreboard") this.continueAfterScoreboard();
    else return;
    this.broadcast();
  }
  tick() {
    if (["lobby", "finished"].includes(this.state.phase)) return;
    if (this.clock.expired) {
      this.advancePhase();
    } else if (Date.now() % 5000 < 500) this.broadcast();
  }
  beginReveal() {
    PartyCardRules.autoSubmit(
      this.state.game!,
      this.currentRound(),
      this.state.players,
    );
    PartyCardRules.beginReveal(this.state.game!);
    this.state.phase = "reveal";
    const count = this.state.game!.revealOrder.length,
      round = this.currentRound();
    this.clock.start(
      round.revealStyle === "one-at-a-time"
        ? Math.max(1, count) * round.revealTimeSeconds
        : round.revealTimeSeconds,
    );
  }
  private beginJudging() {
    this.state.phase = "judging";
    this.clock.start(this.currentRound().judgeTimeSeconds);
  }
  private chooseRandomWinner() {
    const choices = Object.keys(this.state.game!.submissions),
      winner = choices[Math.floor(Math.random() * choices.length)];
    if (winner)
      PartyCardRules.chooseWinner(
        this.state.game!,
        winner,
        this.currentRound().winnerPoints,
      );
    this.beginResults();
  }
  beginResults() {
    this.state.phase = "results";
    this.clock.start(this.currentRound().resultsTimeSeconds);
  }
  private advance() {
    recordScores(this.state.game!, this.state.players);
    const game = this.state.game!,
      round = this.currentRound();
    if (isGameComplete(this.state.settings, game)) {
      this.state.phase = "finished";
      this.clock.clear();
    } else if (game.handIndex + 1 < round.hands) {
      if (this.state.settings.showScoreboardAfterEachHand) {
        this.state.phase = "scoreboard";
        this.clock.start(this.state.settings.scoreboardTimeSeconds);
      } else this.prepareNextHand();
    } else {
      this.state.phase = "scoreboard";
      this.clock.start(this.state.settings.scoreboardTimeSeconds);
    }
  }
  private continueAfterScoreboard() {
    const game = this.state.game!;
    if (game.handIndex + 1 < this.currentRound().hands) this.prepareNextHand();
    else this.beginNextStage();
  }
  private prepareNextHand() {
    const round = this.currentRound();
    this.activateWaitingPlayers();
    PartyCardRules.prepareNextHand(this.state.game!, round, this.state.players);
    this.state.phase = "answering";
    this.clock.start(round.answerTimeSeconds);
  }
  private beginNextStage() {
    const previous = this.state.game!,
      index = nextStageIndex(this.state.settings, previous.roundIndex),
      round = this.state.settings.rounds[index];
    this.activateWaitingPlayers();
    this.state.game = PartyCardRules.createStage(
      round,
      this.state.players,
      this.activePacks(),
      previous.scores,
      previous.totalHandIndex + 1,
      previous.reactionTotals,
      previous.scoreHistory,
      previous,
      previous.cycleIndex + (index === 0 ? 1 : 0),
    );
    this.state.game.roundIndex = index;
    this.state.phase = "answering";
    this.clock.start(round.answerTimeSeconds);
  }
  private activateWaitingPlayers() {
    let seats = this.state.players.filter((player) => !player.spectator).length;
    this.state.players.forEach((player) => {
      if (player.waitingForNextHand && seats < this.state.settings.maxPlayers) {
        player.spectator = false;
        player.waitingForNextHand = false;
        seats += 1;
      }
    });
  }
  currentRound() {
    return this.state.settings.rounds[this.state.game!.roundIndex];
  }
  private activePacks() {
    return this.packs.filter((pack) =>
      this.state.selectedPackIds.includes(pack.id),
    );
  }
}
