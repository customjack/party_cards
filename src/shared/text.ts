export const text = (value: unknown, max: number) =>
  String(value ?? "")
    .trim()
    .slice(0, max);
