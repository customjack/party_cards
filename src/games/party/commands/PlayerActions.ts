import { partyCommands } from "./partyCommands";
import type { ProfilePayload } from "../../../shared/players";
import type { ReactionId } from "../../../engines/cards/party/types";
import type { CommandMessage } from "../../../protocol/commands/Command";
import { commands } from "../../../protocol/commands/builtins";

export class PlayerActions {
  private readonly send: (command: CommandMessage) => void;

  constructor(send: (command: CommandMessage) => void) {
    this.send = send;
  }

  submitCards(cardIds: string[], blankAnswers: Record<string, string> = {}) {
    this.send(partyCommands.submitCards.create({ cardIds, blankAnswers }));
  }
  discardCards(cardIds: string[]) {
    this.send(partyCommands.discardCards.create({ cardIds }));
  }
  unlockCards() {
    this.send(partyCommands.unlockCards.create());
  }
  chooseWinner(playerId: string) {
    this.send(partyCommands.chooseWinner.create({ playerId }));
  }
  react(targetPlayerId: string, reaction: ReactionId) {
    this.send(partyCommands.react.create({ targetPlayerId, reaction }));
  }
  updateProfile(profile: ProfilePayload) {
    this.send(commands.updateProfile.create(profile));
  }
}

export function partyActions(session: {
  sendCommand(message: CommandMessage): void;
}) {
  return new PlayerActions((command) => session.sendCommand(command));
}
