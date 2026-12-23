import type { EngineState } from "../../games/engines/GameEngine";
import type { Player, ProfilePayload } from "../../shared/players";
import type { GameRoom } from "../../server/room/GameRoom";
import type { HostEvent } from "../events";

export type CommandMessage = { type: string; payload?: unknown };

// Only the server constructs this context. None of it is deserialized from a message.
export interface CommandContext {
  readonly room: GameRoom<EngineState>;
  readonly player?: Player;
  readonly remote?: {
    join(profile: ProfilePayload, token: string): void;
    leave(): void;
    send(event: Exclude<HostEvent<EngineState>, { type: "SNAPSHOT" }>): void;
    snapshot(): void;
  };
  reject(reason: string): void;
  broadcast(): void;
}

export abstract class Command<Payload = undefined> {
  abstract readonly type: string;

  create(...args: [Payload] extends [undefined] ? [] : [Payload]) {
    const type: this["type"] = this.type;
    return args.length ? { type, payload: args[0] } : { type };
  }

  receive(context: CommandContext, payload: unknown) {
    if (this.validate(payload)) this.execute(context, payload);
  }

  protected abstract validate(payload: unknown): payload is Payload;
  protected abstract execute(context: CommandContext, payload: Payload): void;
}
