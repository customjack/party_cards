import type { RoomSettings } from "../engines/state";

export type ValidationIssue = { level: "error" | "warning"; message: string };

export interface SettingsSchema<S extends { id: string }> {
  readonly storageKey: string;
  readonly defaults: S;
  normalize(value: Partial<S>): S;
}

export interface GameConfig<S extends RoomSettings, Resource>
  extends SettingsSchema<S> {
  readonly id: string;
  create(name?: string): S;
  validate(
    settings: S,
    playerCount: number,
    resources: Resource[],
  ): ValidationIssue[];
}
