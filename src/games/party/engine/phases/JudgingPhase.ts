import { PartyGamePhase, type PartyPhaseContext } from "./PartyGamePhase";

export class JudgingPhase extends PartyGamePhase {
  readonly id = "judging";
  override enter({ round }: PartyPhaseContext) {
    return round.judgeTimeSeconds;
  }
  advance({ round, game, rules }: PartyPhaseContext) {
    // The judge may already have awarded the point via ChooseWinner.
    if (!game.winnerId) {
      const choices = Object.keys(game.submissions);
      const winner = choices[Math.floor(Math.random() * choices.length)];
      if (winner)
        rules.submissions.chooseWinner(game, winner, round.winnerPoints);
    }
    return "results" as const;
  }
}
