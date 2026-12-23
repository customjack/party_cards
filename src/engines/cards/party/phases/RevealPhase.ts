import { PartyGamePhase, type PartyPhaseContext } from "./PartyGamePhase";

export class RevealPhase extends PartyGamePhase {
  readonly id = "reveal";
  override enter({ round, game, rules }: PartyPhaseContext) {
    rules.submissions.beginReveal(game);
    return round.revealStyle === "one-at-a-time"
      ? Math.max(1, game.revealOrder.length) * round.revealTimeSeconds
      : round.revealTimeSeconds;
  }
  advance() {
    return "judging" as const;
  }
}
