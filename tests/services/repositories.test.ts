import "fake-indexeddb/auto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PackRepository, SettingsRepository } from "../../src/services/storage";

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

it.each([PackRepository, SettingsRepository])(
  "%s isolates built-ins and imports a separate editable copy",
  async (Backend) => {
    const repository = new Backend();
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
