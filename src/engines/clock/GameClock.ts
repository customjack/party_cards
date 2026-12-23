import type { TimerState } from "./timer";

// Deadlines stay on the plain snapshot so all views can render the same clock.
export class GameClock {
  private readonly state: TimerState;
  private readonly now: () => number;

  constructor(state: TimerState, now: () => number = Date.now) {
    this.state = state;
    this.now = now;
  }

  get expired() {
    return (
      this.state.phaseEndsAt != null && this.now() >= this.state.phaseEndsAt
    );
  }

  start(seconds: number) {
    if (this.state.pausedTimeRemainingMs != null)
      this.state.pausedTimeRemainingMs = seconds * 1000;
    else this.state.phaseEndsAt = this.now() + seconds * 1000;
  }

  clear() {
    this.state.phaseEndsAt = undefined;
    this.state.pausedTimeRemainingMs = undefined;
  }

  pause() {
    if (this.state.phaseEndsAt == null) return false;
    this.state.pausedTimeRemainingMs = Math.max(
      0,
      this.state.phaseEndsAt - this.now(),
    );
    this.state.phaseEndsAt = undefined;
    return true;
  }

  resume() {
    if (this.state.pausedTimeRemainingMs == null) return false;
    this.state.phaseEndsAt = this.now() + this.state.pausedTimeRemainingMs;
    this.state.pausedTimeRemainingMs = undefined;
    return true;
  }

  extend(seconds: number) {
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 3600)
      return false;
    if (this.state.pausedTimeRemainingMs != null)
      this.state.pausedTimeRemainingMs += seconds * 1000;
    else if (this.state.phaseEndsAt != null)
      this.state.phaseEndsAt =
        Math.max(this.now(), this.state.phaseEndsAt) + seconds * 1000;
    else return false;
    return true;
  }
}
