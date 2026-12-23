export const themes = {
  light: { label: "Light", motion: null },
  dark: { label: "Dark", motion: "Twinkling stars" },
  retro: { label: "Retro", motion: "Scrolling neon grid" },
  fall: { label: "Fall", motion: "Drifting leaves" },
  winter: { label: "Winter", motion: "Falling snow" },
  zen: { label: "Zen", motion: "Floating petals" },
} as const;

export type Theme = keyof typeof themes;
export const themeIds = Object.keys(themes) as Theme[];

export function readTheme(value: string | null): Theme {
  return themeIds.find((id) => id === value) ?? "light";
}
