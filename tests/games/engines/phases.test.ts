import { expect, it } from "vitest";
import { GameClock } from "../../../src/games/engines/clock/GameClock";
import type { TimerState } from "../../../src/games/engines/clock/timer";
import { GamePhase } from "../../../src/games/engines/phases/GamePhase";
import {
  PhaseRegistry,
  PhaseManager,
} from "../../../src/games/engines/phases/PhaseManager";

type Phase = "open" | "waiting";
class Open extends GamePhase<Phase, string[]> {
  readonly id = "open";
  override enter(events: string[]) {
    events.push("open");
    return 10;
  }
  override exit(events: string[]) {
    events.push("exit");
  }
  advance() {
    return "waiting" as const;
  }
  override onTimeout() {
    return "finished" as const;
  }
}
class Waiting extends GamePhase<Phase, string[]> {
  readonly id = "waiting";
  override enter(events: string[]) {
    events.push("waiting");
    return undefined;
  }
  advance() {
    return "finished" as const;
  }
}
it("supports untimed phases, entry and exit hooks, and separate timeout behavior", () => {
  const events: string[] = [];
  const state: TimerState & { phase: Phase | "lobby" | "finished" } = {
    phase: "lobby",
  };
  const registry = new PhaseRegistry<Phase, string[]>()
    .register(new Open())
    .register(new Waiting());
  const phases = new PhaseManager(
    registry,
    state,
    () => events,
    new GameClock(state, () => 0),
  );
  phases.enter("open");
  expect(state.phaseEndsAt).toBe(10000);
  phases.advance();
  expect(events).toEqual(["open", "exit", "waiting"]);
  expect(state.phaseEndsAt).toBeUndefined();
  phases.stop();
  phases.enter("open");
  phases.advance("timeout");
  expect(state.phase).toBe("finished");
  expect(state.phaseEndsAt).toBeUndefined();
  expect(phases.advance()).toBe(false);
  expect(() => registry.register(new Open())).toThrow(/Duplicate/);
});
