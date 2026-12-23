import type { ProfilePayload } from "../../shared/players";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isProfile(value: unknown): value is ProfilePayload {
  return (
    isRecord(value) &&
    typeof value.name === "string" &&
    typeof value.avatar === "string" &&
    typeof value.avatarColor === "string" &&
    typeof value.spectator === "boolean"
  );
}

export function isStringList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

export function noPayload(value: unknown): value is undefined {
  return value === undefined;
}
