// Registries are scoped to their owner so a mode can supply a different set of entries.
export class Registry<Id extends string, Entry extends { readonly id: Id }> {
  private readonly entries = new Map<Id, Entry>();

  register(entry: Entry) {
    if (this.entries.has(entry.id))
      throw new Error(`Duplicate registration: ${entry.id}`);
    this.entries.set(entry.id, entry);
    return this;
  }

  all() {
    return Array.from(this.entries.values());
  }

  has(id: Id) {
    return this.entries.has(id);
  }

  get(id: Id): Entry {
    const entry = this.entries.get(id);
    if (!entry) throw new Error(`Unknown registration: ${id}`);
    return entry;
  }
}
