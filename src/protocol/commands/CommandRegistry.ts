import type { Command, CommandContext } from "./Command";
import { isRecord } from "./validation";

export class CommandRegistry {
  private readonly commands = new Map<string, Command<unknown>>();

  register(command: Command<unknown>) {
    if (this.commands.has(command.type))
      throw new Error(`Duplicate command: ${command.type}`);
    this.commands.set(command.type, command);
    return this;
  }

  dispatch(context: CommandContext, message: unknown) {
    if (!isRecord(message) || typeof message.type !== "string") return;
    this.commands.get(message.type)?.receive(context, message.payload);
  }
}
