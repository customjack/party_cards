import { partyConfig } from "../../src/games/party/config/partyConfig";
import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PackRepository } from "../../src/games/party/packs/PackRepository";
import { SettingsRepository } from "../../src/services/storage";

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([
  () => new PackRepository(),
  () => new SettingsRepository(partyConfig),
])(
  "%s isolates built-ins and imports a separate editable copy",
  async (Backend) => {
    const repository = Backend();
    const original = repository.all()[0];
    const name = original.name;
    original.name = "Imported copy";
    await repository.remove(original.id);
    const copy = await repository.import(original);
    expect(copy.id).not.toBe(original.id);
    expect(copy.name).toBe("Imported copy");
    expect(repository.all()[0].name).toBe(name);
    expect(repository.all().some((item) => item.id === copy.id)).toBe(true);
    await repository.remove(copy.id);
    expect(repository.all().some((item) => item.id === copy.id)).toBe(false);
  },
);

it("isolates engine settings by schema and preserves custom fields", () => {
  const other = new SettingsRepository({
    defaults: { id: "base", lives: 3 },
    storageKey: "other-game-v1",
    normalize: (value) => ({
      id: value.id ?? "new",
      lives: Math.max(1, value.lives ?? 3),
    }),
  });
  const party = new SettingsRepository(partyConfig);
  const imported = other.import({ lives: 0 });
  expect(other.all()[1]).toEqual({ id: imported.id, lives: 1 });
  expect(party.all()).toEqual([partyConfig.defaults]);
});
