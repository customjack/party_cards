import { it, expect } from "vitest";
import {
  emptyPack,
  PackBuilder,
  pastedCards,
} from "../../../src/games/party/packs/PackBuilder";
import { normalizePack } from "../../../src/games/party/packs/packNormalization";

const source = {
  ...emptyPack(),
  images: { logo: "data:image/png;base64,QQ==" },
  blackCards: [
    { id: "1", text: "Photo", imageId: "logo", imageAlt: "Sun", pick: 3 },
  ],
  whiteCards: [
    { id: "1", text: "", blank: true },
    { id: "2", text: "Moon", imageId: "logo" },
  ],
};
it("merges image references without overwriting the destination or either input", () => {
  const target = {
    ...emptyPack(),
    images: { logo: "data:image/png;base64,Qg==" },
    whiteCards: [{ id: "2", text: "Other", imageId: "logo" }],
  };
  const before = structuredClone([source, target]);
  const result = normalizePack(
    new PackBuilder(target)
      .append(source, "blackCards")
      .append(source, "whiteCards")
      .build(),
  );
  expect([source, target]).toEqual(before);
  expect(result.id).toBe(target.id);
  expect(result.blackCards[0]).toMatchObject({ pick: 3, imageAlt: "Sun" });
  const image = result.blackCards[0].imageId!;
  expect(result.images![image]).toBe(source.images.logo);
  expect(result.images!.logo).toBe(target.images.logo);
  expect(result.whiteCards[2].imageId).toBe(image);
  expect(result.whiteCards[1].blank).toBe(true);
  expect(
    new Set([...result.blackCards, ...result.whiteCards].map((c) => c.id)).size,
  ).toBe(4);
});
it("copies selections in source order and keeps intentional duplicates", () => {
  const target = new PackBuilder(source)
    .append(source, "whiteCards", new Set([1]))
    .build();
  expect(target.whiteCards.map((c) => c.text)).toEqual(["", "Moon", "Moon"]);
  expect(target.whiteCards[2].id).not.toBe("2");
  expect(target.images).toEqual(source.images);
  expect(PackBuilder.duplicate(source).id).not.toBe(source.id);
});
it("pastes one card per non-empty line and rejects oversized cards before editing", () => {
  expect(
    pastedCards("blackCards", " One ____ \r\n\n____ vs ____"),
  ).toMatchObject([{ text: "One ____", pick: 1 }, { pick: 2 }]);
  expect(() => pastedCards("whiteCards", "ok\n" + "x".repeat(181))).toThrow(
    "Card 2",
  );
});
