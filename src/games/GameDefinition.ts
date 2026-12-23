import type { Command } from "../protocol/commands/Command";
import type { GameConfig } from "./GameConfig";
import type { EngineState, GameEngine } from "../engines/GameEngine";
import { Registry } from "../engines/Registry";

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

// A registry groups modes that speak the same snapshot and resource formats.
export class GameRegistry<S extends EngineState, R> {
  private readonly definitions = new Registry<
    string,
    { id: string; definition: GameDefinition<S, R> }
  >();

  register(definition: GameDefinition<S, R>) {
    this.definitions.register({ id: definition.config.id, definition });
    return this;
  }

  has(id: string) {
    return this.definitions.has(id);
  }

  get(id: string) {
    return this.definitions.get(id).definition;
  }
}
