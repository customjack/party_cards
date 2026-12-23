import { PhaseManager } from "../../phases/PhaseManager";
import { partyPhases } from "./phases/partyPhases";
import type { PartyPhaseContext } from "./phases/PartyGamePhase";
import type { PartyPhase } from "./types";
import { roleChangeError } from "./rules/seating";
import type { Player } from "../../../shared/players";
import { GameClock } from "../../clock/GameClock";
import { CardGameEngine } from "../CardGameEngine";
import { partyConfig } from "./config/partyConfig";
import { PartyCardRules } from "./rules/PartyCardRules";
import { recordScores } from "./rules/scoreHistory";
import { createWinRule, nextStageIndex } from "./rules/win/winCondition";
import type { WinRule } from "./rules/win/WinRule";
import type { CardPack, LobbySnapshot } from "./types";
import { projectSnapshot } from "./snapshots/projectSnapshot";

export class PartyCardGameEngine extends CardGameEngine<
  LobbySnapshot,
  CardPack
> {
  readonly phases: PhaseManager<PartyPhase, PartyPhaseContext>;
  private readonly config: typeof partyConfig;
  readonly rules: PartyCardRules;
  private winRule: WinRule;

  constructor(
    state: LobbySnapshot,
    packs: CardPack[],
    broadcast: () => void,
    config = partyConfig,
    rules = new PartyCardRules(),
    phases = partyPhases(),
  ) {
    super(state, packs, broadcast, new GameClock(state));
    this.config = config;
    this.rules = rules;
    this.winRule = createWinRule(state.settings);
    this.phases = new PhaseManager(
      phases,
      state,
      () => ({
        state,
        game: state.game!,
        round: this.currentRound(),
        rules: this.rules,
        winRule: this.winRule,
        prepareNextHand: () => this.prepareNextHand(),
        beginNextStage: () => this.beginNextStage(),
      }),
      this.clock,
    );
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
      this.config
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
    this.phases.enter("answering");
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
  advancePhase(reason: "manual" | "timeout" = "manual") {
    if (this.phases.advance(reason)) this.broadcast();
  }

  protected override onStop() {
    this.phases.stop();
  }
  private prepareNextHand() {
    const round = this.currentRound();
    this.activateWaitingPlayers();
    this.rules.prepareNextHand(this.state.game!, round, this.state.players);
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
