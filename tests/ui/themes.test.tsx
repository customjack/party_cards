import { afterEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  PersonalSettingsProvider,
  usePersonalSettings,
} from "../../src/games/party/ui/personal/PersonalSettings";
import {
  themes,
  themeIds,
  readTheme,
} from "../../src/games/party/ui/personal/themes/catalog";

afterEach(() => vi.unstubAllGlobals());

function Preferences() {
  const { preferences } = usePersonalSettings();
  return (
    <output>
      {preferences.theme} {preferences.motion ? "animated" : "still"}{" "}
      {preferences.cardSize}
    </output>
  );
}

function render(getItem: (key: string) => string | null) {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  vi.stubGlobal("localStorage", { getItem });
  return renderToStaticMarkup(
    <PersonalSettingsProvider>
      <Preferences />
    </PersonalSettingsProvider>,
  );
}

it("restores local appearance alongside existing settings", () => {
  const stored = new Map([
    ["party-cards-theme", "winter"],
    ["party-cards-background-motion", "false"],
    ["party-cards-hand-density", "large"],
  ]);
  const html = render((key) => stored.get(key) ?? null);
  expect(html).toContain("winter still large");
  expect(html).toContain('data-motion="false"');
  expect(html.match(/type="radio"/g)).toHaveLength(themeIds.length);
  for (const id of themeIds) expect(html).toContain(themes[id].label);
});

it("keeps the original light surface when storage is unavailable or a theme is unknown", () => {
  for (const value of [null, "", "unknown", "constructor", "__proto__"])
    expect(readTheme(value)).toBe("light");
  const html = render(() => {
    throw new Error("Storage blocked");
  });
  expect(html).toContain("light animated standard");
  expect(html).not.toContain('class="party-landscape"');
});
