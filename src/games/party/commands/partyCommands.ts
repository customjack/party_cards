import { ChooseWinner } from "./ChooseWinner";
import { DiscardCards } from "./DiscardCards";
import { ReactToCards } from "./ReactToCards";
import { SubmitCards } from "./SubmitCards";
import { UnlockCards } from "./UnlockCards";

export const partyCommands = {
  chooseWinner: new ChooseWinner(),
  discardCards: new DiscardCards(),
  react: new ReactToCards(),
  submitCards: new SubmitCards(),
  unlockCards: new UnlockCards(),
};
