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

  withCommands(extra: readonly Command<unknown>[]) {
    const copy = new CommandRegistry();
    for (const command of this.commands.values()) copy.register(command);
    for (const command of extra) copy.register(command);
    return copy;
  }

  dispatch(context: CommandContext, message: unknown) {
    if (!isRecord(message) || typeof message.type !== "string") return;
    this.commands.get(message.type)?.receive(context, message.payload);
  }
}
