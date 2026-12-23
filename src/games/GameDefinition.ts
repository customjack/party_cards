import type { Command } from "../protocol/commands/Command";
import type { GameConfig } from "./GameConfig";
import type { EngineState, GameEngine } from "../engines/GameEngine";

export type LobbySeed<S extends EngineState> = Pick<
  S,
  "roomCode" | "players" | "settings" | "serverTime"
> & { phase: "lobby" };

export interface GameDefinition<S extends EngineState, R> {
  readonly config: GameConfig<S["settings"], R>;
  readonly commands: readonly Command<unknown>[];
  createEngine(
    lobby: LobbySeed<S>,
    resources: R[],
    broadcast: () => void,
  ): GameEngine<S>;
}
