import type { Player } from "../../../shared/players";
import type {
  LobbySnapshot,
  GameRuntime,
  RoundSettings,
} from "../../../engines/cards/party/types";
import type { PartyCardRules } from "../../../engines/cards/party/rules/PartyCardRules";

// Read-only queries for a projected snapshot. Commands always recheck the host's state.
export class PartyTurn {
  readonly game: GameRuntime;
  readonly round: RoundSettings;
  readonly me?: Player;
  readonly judge?: Player;
  readonly answeringPlayers: Player[];
  readonly remainingDiscards: number;
  readonly canAnswer: boolean;
  readonly reactionCounts: ReturnType<PartyCardRules["reactions"]["counts"]>;
  readonly canReact: (targetPlayerId: string) => boolean;

  constructor(
    snapshot: LobbySnapshot,
    playerId: string,
    rules: PartyCardRules,
  ) {
    const game = snapshot.game;
    if (!game) throw new Error("A turn requires an active game.");
    this.game = game;
    this.round = snapshot.settings.rounds[game.roundIndex];
    const me = snapshot.players.find((player) => player.id === playerId);
    this.me = me;
    this.judge = snapshot.players.find((player) => player.id === game.judgeId);
    this.answeringPlayers = snapshot.players.filter((player) =>
      rules.submissions.canAnswer(game, this.round, player),
    );
    this.canAnswer = !!me && this.answeringPlayers.includes(me);
    this.remainingDiscards = me
      ? rules.discards.remaining(game, this.round, me.id)
      : 0;
    this.reactionCounts = rules.reactions.counts(game);
    this.canReact = (target) =>
      !!me && rules.reactions.canReact(snapshot, me, target);
  }
}
