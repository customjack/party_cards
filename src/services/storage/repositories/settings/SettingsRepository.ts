import type { SettingsSchema } from "../../../../engines/EngineConfig";
import { Repository } from "../Repository";
import { read, write } from "../../browserStorage";

export class SettingsRepository<
  S extends { id: string },
> extends Repository<S> {
  protected readonly builtIns: S[];
  protected readonly normalize: (value: Partial<S>) => S;
  private readonly key: string;

  constructor(schema: SettingsSchema<S>) {
    super();
    this.key = schema.storageKey;
    this.builtIns = [schema.defaults];
    this.normalize = (value) => schema.normalize(value);
  }

  protected savedItems() {
    return read<S>(this.key).map(this.normalize);
  }
  save(settings: S) {
    if (this.isBuiltIn(settings.id)) return;
    const items = read<S>(this.key),
      normalized = this.normalize(settings),
      index = items.findIndex((item) => item.id === settings.id);
    if (index >= 0) items[index] = normalized;
    else items.push(normalized);
    write(this.key, items);
  }
  remove(id: string) {
    if (!this.isBuiltIn(id))
      write(
        this.key,
        read<S>(this.key).filter((item) => item.id !== id),
      );
  }
  import(value: unknown) {
    const settings = this.importedItem(value);
    this.save(settings);
    return settings;
  }
}
