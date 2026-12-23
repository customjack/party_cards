import { renderToStaticMarkup } from "react-dom/server";
import { it, expect, vi } from "vitest";
import { emptyPack } from "../../src/games/party/packs/PackBuilder";
import { CardBrowser } from "../../src/games/party/ui/editor/packs/CardBrowser";
import { MergePacks } from "../../src/games/party/ui/editor/packs/PackTransfer";

const draft = {
  ...emptyPack(),
  name: "Archive",
  whiteCards: Array.from({ length: 5001 }, (_, i) => ({
    text: "Response #" + (i + 1),
    id: String(i),
  })),
};
const props = {
  draft,
  packs: [draft],
  open: vi.fn(),
  deck: "whiteCards" as const,
  update: vi.fn(),
  dirty: false,
};

it("limits large pack rendering to a page and keeps built-in cards selectable", () => {
  const html = renderToStaticMarkup(
    <CardBrowser {...props} locked startAtEnd={false} />,
  );
  expect(html.match(/class="deck-row"/g)).toHaveLength(25);
  expect(html).toContain("Select card 1");
  expect(html).toContain("Next page");
  expect(html).not.toContain("Delete card");
  expect(html).not.toContain("Add card");
  expect(html).not.toContain("<textarea");
});
it("opens the last page after a transfer", () => {
  const html = renderToStaticMarkup(
    <CardBrowser {...props} locked={false} startAtEnd />,
  );
  expect(html).toContain("Response #5001");
  expect(html).not.toContain("Response #5000");
  expect(html).toContain("Paste list");
});
it("previews a merge without offering the current pack as its own source", () => {
  const other = {
    ...emptyPack(),
    name: "Collection",
    whiteCards: [{ text: "yes", id: "1" }],
  };
  const html = renderToStaticMarkup(
    <MergePacks draft={other} packs={[draft, other]} open={vi.fn()} />,
  );
  expect(html).toContain("Merge into Collection");
  expect(html).toContain("5002 responses");
  expect(html).toContain(draft.id);
  expect(html).not.toContain(other.id);
});
