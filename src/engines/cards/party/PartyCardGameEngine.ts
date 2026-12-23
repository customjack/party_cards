import { roleChangeError } from "./rules/seating";
import type { Player } from "../../../shared/players";
import { GameClock } from "../../clock/GameClock";
import { CardGameEngine } from "../CardGameEngine";
import { partyConfig } from "./config/partyConfig";
import { PartyCardRules } from "./PartyCardRules";
import { recordScores } from "./rules/scoreHistory";
import { createWinRule, nextStageIndex } from "./winCondition";
import type { WinRule } from "./rules/win/WinRule";
import type { CardPack, LobbySnapshot } from "./types";
import { projectSnapshot } from "./projectSnapshot";

export class PartyCardGameEngine extends CardGameEngine<
  LobbySnapshot,
  CardPack
> {
  readonly rules: PartyCardRules;
  private winRule: WinRule;

  constructor(
    state: LobbySnapshot,
    packs: CardPack[],
    broadcast: () => void,
    rules = new PartyCardRules(),
  ) {
    super(state, packs, broadcast, new GameClock(state));
    this.rules = rules;
    this.winRule = createWinRule(state.settings);
  }

  viewFor(id: string) {
    return projectSnapshot(this.state, id);
  }
  protected visibleCards(id: string) {
    const game = this.state.game;
    if (!game) return [];
    return [
      game.blackCard,
      ...(game.hands[id] ?? []),
      ...(this.state.phase === "answering"
        ? (game.submissions[id] ?? [])
        : Object.values(game.submissions).flat()),
    ];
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
    this.winRule = createWinRule(this.state.settings);
    this.state.game = this.rules.createStage(round, this.state.players, packs);
    this.state.phase = "answering";
    this.clock?.start(round.answerTimeSeconds);
    this.broadcast();
  }
  override setPlayerScore(playerId: string, score: number) {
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
  beginReveal() {
    this.rules.autoSubmit(
      this.state.game!,
      this.currentRound(),
      this.state.players,
    );
    this.rules.beginReveal(this.state.game!);
    this.state.phase = "reveal";
    const count = this.state.game!.revealOrder.length,
      round = this.currentRound();
    this.clock?.start(
      round.revealStyle === "one-at-a-time"
        ? Math.max(1, count) * round.revealTimeSeconds
        : round.revealTimeSeconds,
    );
  }
  private beginJudging() {
    this.state.phase = "judging";
    this.clock?.start(this.currentRound().judgeTimeSeconds);
  }
  private chooseRandomWinner() {
    const choices = Object.keys(this.state.game!.submissions),
      winner = choices[Math.floor(Math.random() * choices.length)];
    if (winner)
      this.rules.chooseWinner(
        this.state.game!,
        winner,
        this.currentRound().winnerPoints,
      );
    this.beginResults();
  }
  beginResults() {
    this.state.phase = "results";
    this.clock?.start(this.currentRound().resultsTimeSeconds);
  }
  private advance() {
    recordScores(this.state.game!, this.state.players);
    const game = this.state.game!,
      round = this.currentRound();
    if (this.winRule.isComplete(game)) {
      this.state.phase = "finished";
      this.clock?.clear();
    } else if (game.handIndex + 1 < round.hands) {
      if (this.state.settings.showScoreboardAfterEachHand) {
        this.state.phase = "scoreboard";
        this.clock?.start(this.state.settings.scoreboardTimeSeconds);
      } else this.prepareNextHand();
    } else {
      this.state.phase = "scoreboard";
      this.clock?.start(this.state.settings.scoreboardTimeSeconds);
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
    this.rules.prepareNextHand(this.state.game!, round, this.state.players);
    this.state.phase = "answering";
    this.clock?.start(round.answerTimeSeconds);
  }
  private beginNextStage() {
    const previous = this.state.game!,
      index = nextStageIndex(this.state.settings, previous.roundIndex),
      round = this.state.settings.rounds[index];
    this.activateWaitingPlayers();
    this.state.game = this.rules.createStage(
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
    this.clock?.start(round.answerTimeSeconds);
  }
  currentRound() {
    return this.state.settings.rounds[this.state.game!.roundIndex];
  }
  override roleChangeError(id: string, spectator: boolean) {
    return roleChangeError(this.state, id, spectator);
  }
  override onPlayerRoleChanged(player: Player) {
    const game = this.state.game;
    if (!game || !player.spectator) return;
    if (["answering", "reveal", "judging"].includes(this.state.phase)) {
      this.rules.unlock(game, player.id);
      game.revealOrder = game.revealOrder.filter((id) => id !== player.id);
    }
    this.replaceJudge(player.id);
  }

  private replaceJudge(id: string) {
    const game = this.state.game;
    if (!game || game.judgeId !== id) return;
    const replacement = this.state.players.find(
      (p) => !p.spectator && p.connected,
    );
    game.judgeId = replacement?.id ?? "host";
    if (
      this.state.phase === "answering" &&
      !this.currentRound().allowJudgeToSubmit
    )
      this.rules.unlock(game, game.judgeId);
  }

  override onPlayerRemoved(playerId: string) {
    const game = this.state.game;
    if (!game) return;
    delete game.hands[playerId];
    delete game.discardsThisTurn[playerId];
    delete game.discardsThisStage[playerId];
    delete game.submissions[playerId];
    delete game.scores[playerId];
    delete game.reactions[playerId];
    delete game.reactionTotals[playerId];
    game.lockedPlayerIds = game.lockedPlayerIds.filter((id) => id !== playerId);
    game.revealOrder = game.revealOrder.filter((id) => id !== playerId);
    Object.values(game.reactions).forEach((reactions) => {
      const remaining = reactions.filter(
        (reaction) => reaction.targetPlayerId !== playerId,
      );
      reactions.splice(0, reactions.length, ...remaining);
    });
    if (game.winnerId === playerId) game.winnerId = undefined;
    this.replaceJudge(playerId);
  }
}
