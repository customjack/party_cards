import type { LobbySnapshot } from "../../engines/cards/party/types";
import type { CommandMessage } from "../../protocol/commands";
import { PlayerActions } from "../../engines/cards/party/commands/PlayerActions";
import type { RoomAdmin } from "../../server/GameServer";

export type { PlayerActions };

export type ConnectionState =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected";

export abstract class GameSession {
  readonly player = new PlayerActions((command) => this.sendCommand(command));
  readonly admin?: RoomAdmin<LobbySnapshot>;
  get snapshot(): LobbySnapshot | undefined {
    return undefined;
  }
  abstract sendCommand(command: CommandMessage): void;
  abstract get localPlayerId(): string;
  abstract getImage(imageId: string): Promise<string | undefined>;
  abstract destroy(): void;

  leave() {
    this.destroy();
  }

  private readonly snapshotListeners = new Set<
    (snapshot: LobbySnapshot) => void
  >();
  private readonly errorListeners = new Set<(message: string) => void>();
  private readonly statusListeners = new Set<
    (state: ConnectionState) => void
  >();
  protected connectionState: ConnectionState = "connecting";
  onSnapshot(listener: (snapshot: LobbySnapshot) => void) {
    this.snapshotListeners.add(listener);
    return () => this.snapshotListeners.delete(listener);
  }
  onError(listener: (message: string) => void) {
    this.errorListeners.add(listener);
    return () => this.errorListeners.delete(listener);
  }
  onStatus(listener: (state: ConnectionState) => void) {
    this.statusListeners.add(listener);
    listener(this.connectionState);
    return () => this.statusListeners.delete(listener);
  }
  protected emit(snapshot: LobbySnapshot) {
    this.snapshotListeners.forEach((listener) =>
      listener(structuredClone(snapshot)),
    );
  }
  protected fail(message: string) {
    this.errorListeners.forEach((listener) => listener(message));
  }
  protected setStatus(state: ConnectionState) {
    this.connectionState = state;
    this.statusListeners.forEach((listener) => listener(state));
  }
}
