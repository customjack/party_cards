import { recordScores } from "../rules/scoreHistory";
import { PartyGamePhase, type PartyPhaseContext } from "./PartyGamePhase";

export class ResultsPhase extends PartyGamePhase {
  readonly id = "results";
  override enter({ round }: PartyPhaseContext) {
    return round.resultsTimeSeconds;
  }
  advance({ state, game, round, winRule, prepareNextHand }: PartyPhaseContext) {
    recordScores(game, state.players);
    if (winRule.isComplete(game)) return "finished" as const;
    if (
      game.handIndex + 1 >= round.hands ||
      state.settings.showScoreboardAfterEachHand
    )
      return "scoreboard" as const;
    prepareNextHand();
    return "answering" as const;
  }
}
