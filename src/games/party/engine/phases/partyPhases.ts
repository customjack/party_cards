import { PhaseRegistry } from "../../../../engines/phases/PhaseManager";
import type { PartyPhase } from "../types";
import type { PartyPhaseContext } from "./PartyGamePhase";
import { AnsweringPhase } from "./AnsweringPhase";
import { RevealPhase } from "./RevealPhase";
import { JudgingPhase } from "./JudgingPhase";
import { ResultsPhase } from "./ResultsPhase";
import { ScoreboardPhase } from "./ScoreboardPhase";

export function partyPhases() {
  return new PhaseRegistry<PartyPhase, PartyPhaseContext>()
    .register(new AnsweringPhase())
    .register(new RevealPhase())
    .register(new JudgingPhase())
    .register(new ResultsPhase())
    .register(new ScoreboardPhase());
}
