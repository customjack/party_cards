import { useContext } from "react";
import { GameTitle } from "../../../../../ui/layout/TopBar";
import { CardImage } from "../../cards/CardImage";
import { Crown } from "lucide-react";

export const renderPrompt = (value: string) =>
  value.split("____").map((part, index, all) => (
    <span key={index}>
      {part}
      {index < all.length - 1 && <u>________</u>}
    </span>
  ));

export function BlackCardView({
  imageId,
  imageAlt,
  text,
  pick,
  judge,
}: {
  imageId?: string;
  imageAlt?: string;
  text: string;
  pick: number;
  judge?: string;
}) {
  const title = useContext(GameTitle);
  return (
    <article className="black-card">
      <small>
        {title.toUpperCase()} · PICK {pick}
      </small>
      <CardImage imageId={imageId} alt={imageAlt || text || "Prompt image"} />
      {text && <h1>{renderPrompt(text)}</h1>}
      <footer>
        <Crown /> {judge ?? "Judge"}
      </footer>
    </article>
  );
}
