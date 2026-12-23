import { PartyGamePhase, type PartyPhaseContext } from "./PartyGamePhase";

export class ScoreboardPhase extends PartyGamePhase {
  readonly id = "scoreboard";
  override enter({ state }: PartyPhaseContext) {
    return state.settings.scoreboardTimeSeconds;
  }
  advance({ game, round, prepareNextHand, beginNextStage }: PartyPhaseContext) {
    if (game.handIndex + 1 < round.hands) prepareNextHand();
    else beginNextStage();
    return "answering" as const;
  }
}
