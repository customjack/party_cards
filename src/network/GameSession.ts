import Peer from "peerjs";
import { type LobbySnapshot } from "../domain/types";

export type ConnectionState =
  "connecting" | "connected" | "reconnecting" | "disconnected";

export abstract class GameSession {
  protected peer?: Peer;
  protected snapshotListeners = new Set<(snapshot: LobbySnapshot) => void>();
  protected errorListeners = new Set<(message: string) => void>();
  protected statusListeners = new Set<(state: ConnectionState) => void>();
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
  get localPlayerId(): string | undefined {
    return this.peer?.id;
  }
  async getImage(_imageId: string): Promise<string | undefined> {
    return undefined;
  }
  destroy() {
    this.peer?.destroy();
  }
}
