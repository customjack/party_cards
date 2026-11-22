import { databaseRead, databaseWrite, databaseDelete } from "../database";
import { builtInPacks, isBuiltInPack } from "../../domain/defaults";
import { type CardPack } from "../../domain/types";
import { read, PACK_KEY } from "./browserStorage";
import { normalizePack } from "./packNormalization";

export class PackRepository {
  private packs: CardPack[] = [];
  private loading?: Promise<void>;
  load() {
    return (this.loading ??= this.initialize().catch((error) => {
      this.loading = undefined;
      throw error;
    }));
  }
  private async initialize() {
    const stored = await databaseRead<CardPack[]>("packs");
    const legacy = read<CardPack>(PACK_KEY).filter(
      (pack) => !isBuiltInPack(pack.id),
    );
    for (const pack of legacy) {
      if (!stored.some((item) => item.id === pack.id)) {
        const normalized = normalizePack(pack);
        await databaseWrite("packs", normalized);
        stored.push(normalized);
      }
    }
    // Remove the old copy only after every migration write has committed.
    if (legacy.length) localStorage.removeItem(PACK_KEY);
    this.packs = stored
      .filter((pack) => !isBuiltInPack(pack.id))
      .map(normalizePack);
  }
  all() {
    return [...structuredClone(builtInPacks), ...structuredClone(this.packs)];
  }
  async save(pack: CardPack) {
    if (isBuiltInPack(pack.id)) return;
    await this.load();
    const normalized = normalizePack(pack);
    await databaseWrite("packs", normalized);
    this.packs = [
      ...this.packs.filter((item) => item.id !== pack.id),
      normalized,
    ];
  }
  async remove(id: string) {
    if (isBuiltInPack(id)) return;
    await this.load();
    await databaseDelete("packs", id);
    this.packs = this.packs.filter((pack) => pack.id !== id);
  }
  async import(value: unknown) {
    const pack = normalizePack({
      ...(value as CardPack),
      id: crypto.randomUUID(),
    });
    await this.save(pack);
    return pack;
  }
}
