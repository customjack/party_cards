import { describe, expect, it } from "vitest";
import { defaultGameTemplate } from "../../../../../src/games/party/config/defaults";
import { canReactDuringPhase } from "../../../../../src/games/engines/cards/party/rules/reactions/ReactionRules";
import type { LobbySnapshot } from "../../../../../src/games/engines/cards/party/types";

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
