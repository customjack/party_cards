import { defaultGameTemplate } from "../../domain/defaults";
import { type GameSettings } from "../../domain/types";
import { read, SETTINGS_KEY, write } from "./browserStorage";
import { normalizeSettings } from "./settingsNormalization";

export class SettingsRepository {
  all() {
    return [
      structuredClone(defaultGameTemplate),
      ...read<GameSettings>(SETTINGS_KEY).map(normalizeSettings),
    ];
  }
  save(settings: GameSettings) {
    if (settings.id === defaultGameTemplate.id) return;
    const items = read<GameSettings>(SETTINGS_KEY),
      normalized = normalizeSettings(settings),
      index = items.findIndex((item) => item.id === settings.id);
    if (index >= 0) items[index] = normalized;
    else items.push(normalized);
    write(SETTINGS_KEY, items);
  }
  remove(id: string) {
    if (id !== defaultGameTemplate.id)
      write(
        SETTINGS_KEY,
        read<GameSettings>(SETTINGS_KEY).filter((item) => item.id !== id),
      );
  }
  import(value: unknown) {
    const settings = normalizeSettings({
      ...(value as GameSettings),
      id: crypto.randomUUID(),
    });
    this.save(settings);
    return settings;
  }
}
