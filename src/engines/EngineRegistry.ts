import type { Command } from "../protocol/commands/Command";
import type { EngineConfig } from "./EngineConfig";
import type { EngineState, GameEngine } from "./GameEngine";
import { Registry } from "./Registry";

export type LobbySeed<S extends EngineState> = Pick<
  S,
  "roomCode" | "players" | "settings" | "serverTime"
> & { phase: "lobby" };

export interface EngineDefinition<S extends EngineState, R> {
  readonly config: EngineConfig<S["settings"], R>;
  readonly commands: readonly Command<unknown>[];
  create(
    lobby: LobbySeed<S>,
    resources: R[],
    broadcast: () => void,
  ): GameEngine<S>;
}

// A registry groups modes that speak the same snapshot and resource formats.
export class EngineRegistry<S extends EngineState, R> {
  private readonly definitions = new Registry<
    string,
    { id: string; definition: EngineDefinition<S, R> }
  >();

  register(definition: EngineDefinition<S, R>) {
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
