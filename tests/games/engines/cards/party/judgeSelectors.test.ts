import { it, expect } from "vitest";
import { judgeSelectors } from "../../../../../src/games/engines/cards/party/rules/judges/judgeSelectors";

const turn = { judgeId: "one", winnerId: "three" };
it("uses a seated winner and rotates when the winner leaves", () => {
  const selector = judgeSelectors["previous-winner"];
  expect(selector.select(["one", "two", "three"], turn)).toBe("three");
  expect(selector.select(["one", "two"], turn)).toBe("two");
});
it("excludes the current judge from random selection whenever possible", () => {
  expect(judgeSelectors.random.select(["one", "two"], turn)).toBe("two");
  expect(judgeSelectors.random.select(["one"], turn)).toBe("one");
});
it("wraps rotation and handles an empty table", () => {
  expect(judgeSelectors.rotate.select(["two", "one"], turn)).toBe("two");
  for (const selector of Object.values(judgeSelectors))
    expect(selector.select([], turn)).toBe("host");
});
