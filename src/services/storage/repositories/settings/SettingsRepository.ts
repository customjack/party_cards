import { Repository } from "../Repository";
import { defaultGameTemplate } from "../../../../domain/defaults";
import { type GameSettings } from "../../../../domain/types";
import { read, SETTINGS_KEY, write } from "../../browserStorage";
import { normalizeSettings } from "./settingsNormalization";

export class SettingsRepository extends Repository<GameSettings> {
  protected readonly builtIns = [defaultGameTemplate];
  protected readonly normalize = normalizeSettings;

  protected savedItems() {
    return read<GameSettings>(SETTINGS_KEY).map(this.normalize);
  }
  save(settings: GameSettings) {
    if (this.isBuiltIn(settings.id)) return;
    const items = read<GameSettings>(SETTINGS_KEY),
      normalized = this.normalize(settings),
      index = items.findIndex((item) => item.id === settings.id);
    if (index >= 0) items[index] = normalized;
    else items.push(normalized);
    write(SETTINGS_KEY, items);
  }
  remove(id: string) {
    if (!this.isBuiltIn(id))
      write(
        SETTINGS_KEY,
        read<GameSettings>(SETTINGS_KEY).filter((item) => item.id !== id),
      );
  }
  import(value: unknown) {
    const settings = this.importedItem(value);
    this.save(settings);
    return settings;
  }
}
