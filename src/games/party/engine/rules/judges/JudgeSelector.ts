import type { TurnState } from "../../types";

export type JudgeContext = Pick<TurnState, "judgeId" | "winnerId">;

export abstract class JudgeSelector {
  abstract readonly label: string;

  select(ids: readonly string[], turn: JudgeContext): string {
    if (ids.length < 2) return ids[0] ?? "host";
    return this.choose(ids, turn);
  }

  protected abstract choose(ids: readonly string[], turn: JudgeContext): string;

  protected rotate(ids: readonly string[], current: string) {
    const index = Math.max(0, ids.indexOf(current));
    return ids[(index + 1) % ids.length];
  }
}
