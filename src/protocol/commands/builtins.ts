import { CommandRegistry } from "./CommandRegistry";
import {
  Join,
  Leave,
  Ping,
  RequestImage,
  RequestSnapshot,
} from "./connection/ConnectionCommands";
import { UpdateProfile } from "./player/UpdateProfile";
// Definitions are stateless. Each room decides which definitions to install.
export const commands = {
  join: new Join(),
  leave: new Leave(),
  ping: new Ping(),
  requestImage: new RequestImage(),
  requestSnapshot: new RequestSnapshot(),
  updateProfile: new UpdateProfile(),
};

export function createCommandRegistry() {
  const registry = new CommandRegistry();
  for (const command of Object.values(commands)) registry.register(command);
  return registry;
}
