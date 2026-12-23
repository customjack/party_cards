import type { EngineState } from "../../../games/engines/GameEngine";
import Peer from "peerjs";
import { GameSession } from "../GameSession";
import { getPeerOptions } from "./peerConfig";

export abstract class PeerSession<
  S extends EngineState,
> extends GameSession<S> {
  protected peer?: Peer;

  protected abstract onPeerOpen(): void;
  protected abstract scheduleReconnect(): void;
  protected abstract onPeerError(type: string, message: string): void;

  protected openPeer(id: string) {
    const peer = new Peer(id, getPeerOptions());
    this.peer = peer;
    // Replaced peers can still emit events during recovery.
    peer.on("open", () => {
      if (peer === this.peer) this.onPeerOpen();
    });
    peer.on("disconnected", () => {
      if (peer === this.peer) this.scheduleReconnect();
    });
    peer.on("error", ({ type, message }) => {
      if (peer !== this.peer) return;
      if (
        ["network", "socket-error", "socket-closed", "server-error"].includes(
          type,
        )
      )
        this.scheduleReconnect();
      else this.onPeerError(type, message);
    });
    return peer;
  }

  override destroy() {
    const peer = this.peer;
    this.peer = undefined;
    peer?.destroy();
  }
}
