import { PartyGamePhase, type PartyPhaseContext } from "./PartyGamePhase";

export class AnsweringPhase extends PartyGamePhase {
  readonly id = "answering";
  override enter({ round }: PartyPhaseContext) {
    return round.answerTimeSeconds;
  }
  advance({ game, rules, round, state }: PartyPhaseContext) {
    rules.submissions.autoSubmit(game, round, state.players);
    return "reveal" as const;
  }
}
