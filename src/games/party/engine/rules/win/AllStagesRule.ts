import type { GameRuntime, RoundSettings } from "../../types";
import { WinRule } from "./WinRule";

export class AllStagesRule extends WinRule {
  readonly summary = "All stages";
  readonly description = "Highest score after all stages";
  private readonly rounds: RoundSettings[];

  constructor(rounds: RoundSettings[]) {
    super();
    this.rounds = rounds;
  }

  isComplete(game: GameRuntime) {
    const last = this.rounds.length - 1;
    return (
      game.roundIndex >= last && game.handIndex + 1 >= this.rounds[last].hands
    );
  }
}
