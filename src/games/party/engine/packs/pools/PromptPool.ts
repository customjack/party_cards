import type { CardPack, BlackCard } from "../../types";
import { CardPool } from "../CardPool";

export class PromptPool extends CardPool<BlackCard> {
  protected cards(pack: CardPack) {
    return pack.blackCards;
  }
}
