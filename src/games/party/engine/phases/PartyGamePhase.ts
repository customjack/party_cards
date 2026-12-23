import { GamePhase } from "../../../../engines/phases/GamePhase";
import type { PartyCardRules } from "../rules/PartyCardRules";
import type { WinRule } from "../rules/win/WinRule";
import type {
  GameRuntime,
  LobbySnapshot,
  PartyPhase,
  RoundSettings,
} from "../types";

export interface PartyPhaseContext {
  state: LobbySnapshot;
  game: GameRuntime;
  round: RoundSettings;
  rules: PartyCardRules;
  winRule: WinRule;
  prepareNextHand(): void;
  beginNextStage(): void;
}

export abstract class PartyGamePhase extends GamePhase<
  PartyPhase,
  PartyPhaseContext
> {}
