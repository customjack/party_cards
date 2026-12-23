import type { ProfilePayload } from "../shared/players";
import type { ReactionId } from "../engines/cards/party/types";
import type { CommandMessage } from "./commands/Command";
import { commands } from "./commands/builtins";

export class PlayerActions {
  private readonly send: (command: CommandMessage) => void;

  constructor(send: (command: CommandMessage) => void) {
    this.send = send;
  }

  submitCards(cardIds: string[], blankAnswers: Record<string, string> = {}) {
    this.send(commands.submitCards.create({ cardIds, blankAnswers }));
  }
  discardCards(cardIds: string[]) {
    this.send(commands.discardCards.create({ cardIds }));
  }
  unlockCards() {
    this.send(commands.unlockCards.create());
  }
  chooseWinner(playerId: string) {
    this.send(commands.chooseWinner.create({ playerId }));
  }
  react(targetPlayerId: string, reaction: ReactionId) {
    this.send(commands.react.create({ targetPlayerId, reaction }));
  }
  updateProfile(profile: ProfilePayload) {
    this.send(commands.updateProfile.create(profile));
  }
}
