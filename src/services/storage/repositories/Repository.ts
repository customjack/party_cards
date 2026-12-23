// Built-ins are read-only. Each backend controls when its writes commit.
export abstract class Repository<T extends { id: string }> {
  protected abstract readonly builtIns: readonly T[];
  protected abstract readonly normalize: (value: Partial<T>) => T;
  protected abstract savedItems(): T[];

  abstract save(item: T): void | Promise<void>;
  abstract remove(id: string): void | Promise<void>;
  abstract import(value: unknown): T | Promise<T>;

  all(): T[] {
    return [...structuredClone(this.builtIns), ...this.savedItems()];
  }

  protected isBuiltIn(id: string) {
    return this.builtIns.some((item) => item.id === id);
  }

  protected importedItem(value: unknown): T {
    return this.normalize({
      ...(value as Partial<T>),
      id: crypto.randomUUID(),
    });
  }
}
