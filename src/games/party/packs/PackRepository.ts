import { Repository } from "../../../services/storage/repositories/Repository";
import {
  databaseRead,
  databaseWrite,
  databaseDelete,
} from "../../../services/storage/database";
import { builtInPacks, isBuiltInPack } from "./builtIns";
import { type CardPack } from "../engine/types";
import { read } from "../../../services/storage/browserStorage";
import { normalizePack } from "./packNormalization";

const PACK_KEY = "party-cards-packs-v1";

export class PackRepository extends Repository<CardPack> {
  protected readonly builtIns = builtInPacks;
  protected readonly normalize = normalizePack;

  protected override isBuiltIn = isBuiltInPack;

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
      (pack) => !this.isBuiltIn(pack.id),
    );
    for (const pack of legacy) {
      if (!stored.some((item) => item.id === pack.id)) {
        const normalized = this.normalize(pack);
        await databaseWrite("packs", normalized);
        stored.push(normalized);
      }
    }
    // Remove the old copy only after every migration write has committed.
    if (legacy.length) localStorage.removeItem(PACK_KEY);
    this.packs = stored
      .filter((pack) => !this.isBuiltIn(pack.id))
      .map(this.normalize);
  }
  protected savedItems() {
    return structuredClone(this.packs);
  }
  async save(pack: CardPack) {
    if (this.isBuiltIn(pack.id)) return;
    await this.load();
    const normalized = this.normalize(pack);
    await databaseWrite("packs", normalized);
    this.packs = [
      ...this.packs.filter((item) => item.id !== pack.id),
      normalized,
    ];
  }
  async remove(id: string) {
    if (this.isBuiltIn(id)) return;
    await this.load();
    await databaseDelete("packs", id);
    this.packs = this.packs.filter((pack) => pack.id !== id);
  }
  async import(value: unknown) {
    const pack = this.importedItem(value);
    await this.save(pack);
    return pack;
  }
}
