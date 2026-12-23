import type { GameClock } from "../clock/GameClock";
import { Registry } from "../../../shared/Registry";
import type { GamePhase } from "./GamePhase";

export class PhaseRegistry<Id extends string, C> extends Registry<
  Id,
  GamePhase<Id, C>
> {}

export class PhaseManager<Id extends string, C> {
  private readonly registry: PhaseRegistry<Id, C>;
  private readonly context: () => C;
  private readonly state: { phase: Id | "lobby" | "finished" };
  private readonly clock?: GameClock;

  constructor(
    registry: PhaseRegistry<Id, C>,
    state: { phase: Id | "lobby" | "finished" },
    context: () => C,
    clock?: GameClock,
  ) {
    this.registry = registry;
    this.state = state;
    this.context = context;
    this.clock = clock;
  }

  private current() {
    const id = this.state.phase;
    if (id !== "lobby" && id !== "finished") return this.registry.get(id);
  }

  enter(id: Id | "finished") {
    this.transition(id, this.current() ? this.context() : undefined);
  }

  private transition(id: Id | "finished", previous?: C) {
    const next = id === "finished" ? undefined : this.registry.get(id);
    if (previous !== undefined) this.current()?.exit(previous);
    this.state.phase = id;
    const duration = next?.enter(this.context());
    if (duration == null) this.clock?.clear();
    else this.clock?.start(duration);
  }

  advance(reason: "manual" | "timeout" = "manual") {
    const current = this.current();
    if (!current) return false;
    const context = this.context();
    const next =
      reason === "timeout"
        ? current.onTimeout(context)
        : current.advance(context);
    this.transition(next, context);
    return true;
  }

  stop() {
    this.current()?.exit(this.context());
    this.state.phase = "lobby";
    this.clock?.clear();
  }
}
