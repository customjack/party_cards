import type { CardPack, WhiteCard } from "../../types";
import { CardPool } from "../CardPool";

export class ResponsePool extends CardPool<WhiteCard> {
  protected cards(pack: CardPack) {
    return pack.whiteCards;
  }
  protected override key(card: WhiteCard) {
    return card.blank ? "__blank_response__" : super.key(card);
  }
}
