import { describe, expect, it } from "vitest";
import { viewportFit } from "../../src/games/party/ui/game/viewport/viewportFit";

describe("cinematic viewport fitting", () => {
  it.each([
    [1920, 900, 1920, 1600],
    [390, 650, 390, 2400],
    [844, 260, 1000, 1200],
    [320, 450, 700, 900],
    [3840, 1900, 3840, 700],
  ])(
    "keeps all content inside %sx%s without stretching or upscaling",
    (w, h, cw, ch) => {
      const scale = viewportFit(w, h, cw, ch);
      expect(cw * scale).toBeLessThanOrEqual(w + 0.001);
      expect(ch * scale).toBeLessThanOrEqual(h + 0.001);
      expect(scale).toBeGreaterThan(0);
      expect(scale).toBeLessThanOrEqual(1);
    },
  );
  it("handles an unmeasured or temporarily hidden frame", () => {
    expect(viewportFit(0, 0, 100, 100)).toBe(1);
    expect(viewportFit(100, 100, 0, 0)).toBe(1);
  });
});
