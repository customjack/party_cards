import { expect, it } from "vitest";
import { GameClock } from "../../../src/games/engines/clock/GameClock";
import type { TimerState } from "../../../src/games/engines/clock/timer";

it("carries a pause across phase boundaries and clears both clock fields", () => {
  let now = 100;
  const state: TimerState = {};
  const clock = new GameClock(state, () => now);
  expect(clock.extend(10)).toBe(false);
  clock.start(5);
  now += 2200;
  clock.pause();
  expect(state.pausedTimeRemainingMs).toBe(2800);
  clock.start(3);
  now += 9000;
  expect(clock.expired).toBe(false);
  clock.resume();
  expect(state.phaseEndsAt).toBe(now + 3000);
  now += 3000;
  expect(clock.expired).toBe(true);
  clock.clear();
  expect(clock.expired).toBe(false);
  expect(clock.resume()).toBe(false);
});
