import { describe, expect, it } from "vitest";
import { defaultGameTemplate } from "../../src/domain/defaults";
import { canReactDuringPhase } from "../../src/domain/rules/reactionRules";
import type { LobbySnapshot } from "../../src/domain/types";

const phases: LobbySnapshot["phase"][] = [
  "lobby",
  "answering",
  "reveal",
  "judging",
  "results",
  "scoreboard",
  "finished",
];

describe("reaction timing", () => {
  it.each(phases)(
    "allows reveal and judging by default (phase: %s)",
    (phase) => {
      expect(defaultGameTemplate.rounds[0].allowReactionsAfterReveal).toBe(
        false,
      );
      expect(canReactDuringPhase(phase, defaultGameTemplate.rounds[0])).toBe(
        phase === "reveal" || phase === "judging",
      );
    },
  );

  it.each(phases)("optionally also allows results (phase: %s)", (phase) => {
    expect(
      canReactDuringPhase(phase, { allowReactionsAfterReveal: true }),
    ).toBe(["reveal", "judging", "results"].includes(phase));
  });
});
