import { CommandRegistry } from "./CommandRegistry";
import {
  Join,
  Leave,
  Ping,
  RequestImage,
  RequestSnapshot,
} from "./connection/ConnectionCommands";
import { UpdateProfile } from "./player/UpdateProfile";
import { ChooseWinner } from "./player/gameplay/ChooseWinner";
import { DiscardCards } from "./player/gameplay/DiscardCards";
import { ReactToCards } from "./player/gameplay/ReactToCards";
import { SubmitCards } from "./player/gameplay/SubmitCards";
import { UnlockCards } from "./player/gameplay/UnlockCards";

// Definitions are stateless. Each room decides which definitions to install.
export const commands = {
  join: new Join(),
  leave: new Leave(),
  ping: new Ping(),
  requestImage: new RequestImage(),
  requestSnapshot: new RequestSnapshot(),
  updateProfile: new UpdateProfile(),
  chooseWinner: new ChooseWinner(),
  discardCards: new DiscardCards(),
  react: new ReactToCards(),
  submitCards: new SubmitCards(),
  unlockCards: new UnlockCards(),
};

export function createCommandRegistry() {
  const registry = new CommandRegistry();
  for (const command of Object.values(commands)) registry.register(command);
  return registry;
}
