import { GameEngine, type EngineState } from "../GameEngine";
import type { GameClock } from "../clock/GameClock";

type Pack = { id: string; images?: Record<string, string> };

export abstract class CardGameEngine<
  S extends EngineState & { selectedPackIds: string[] },
  P extends Pack,
> extends GameEngine<S> {
  private readonly packs: P[];
  private readonly images = new Map<string, string>();

  constructor(state: S, packs: P[], broadcast: () => void, clock?: GameClock) {
    super(state, broadcast, clock);
    this.packs = structuredClone(packs);
    for (const pack of this.packs)
      for (const [id, data] of Object.entries(pack.images ?? {}))
        this.images.set(`${pack.id}:${id}`, data);
  }

  override selectResources(ids: string[]) {
    this.state.selectedPackIds = [...ids];
  }

  protected activePacks() {
    return this.packs.filter((pack) =>
      this.state.selectedPackIds.includes(pack.id),
    );
  }

  protected abstract visibleCards(playerId: string): { imageId?: string }[];

  override imageFor(playerId: string, imageId: string) {
    if (
      playerId === "host" ||
      this.visibleCards(playerId).some((card) => card.imageId === imageId)
    )
      return this.images.get(imageId);
  }
}
