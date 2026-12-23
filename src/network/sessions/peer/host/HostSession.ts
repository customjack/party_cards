import { engineFor } from "../../../../engines/cards/party/definition";
import type { LobbySnapshot } from "../../../../engines/cards/party/types";
import type { DataConnection } from "peerjs";
import type { ProfilePayload } from "../../../../shared/players";
import type {
  CardPack,
  GameSettings,
} from "../../../../engines/cards/party/types";
import type {
  CommandMessage,
  CommandRegistry,
} from "../../../../protocol/commands";
import { GameServer, type RoomAdmin } from "../../../../server/GameServer";
import { makeCode, PREFIX } from "../../../identity";
import { PeerSession } from "../PeerSession";

export class HostSession extends PeerSession {
  private readonly server: GameServer<LobbySnapshot, CardPack>;
  readonly admin: RoomAdmin<LobbySnapshot>;
  private readonly clock: number;
  private readonly connections = new Map<
    string,
    {
      lastSeen: number;
      close: () => void;
    }
  >();
  private signalingRetry?: number;
  private hasOpened = false;

  constructor(
    host: ProfilePayload,
    settings: GameSettings,
    packs: CardPack[],
    commands?: CommandRegistry,
  ) {
    super();
    const code = makeCode();
    this.server = new GameServer({
      code,
      host,
      settings,
      definition: engineFor(settings),
      resources: packs,
      commands,
      onSnapshot: (snapshot) => this.emit(snapshot),
      onError: (reason) => this.fail(reason),
    });
    this.admin = this.server.admin;
    const peer = this.openPeer(`${PREFIX}${code}`);
    peer.on("connection", (connection) => {
      if (this.peer === peer) this.accept(connection);
    });
    this.clock = window.setInterval(() => this.tick(), 500);
  }

  override get localPlayerId() {
    return "host";
  }
  override get snapshot() {
    return this.server.snapshot;
  }
  override async getImage(imageId: string) {
    return this.server.getImage(imageId);
  }
  sendCommand(command: CommandMessage) {
    this.server.executeLocal(command);
  }

  override destroy() {
    clearInterval(this.clock);
    if (this.signalingRetry) clearTimeout(this.signalingRetry);
    this.connections.clear();
    this.server.destroy();
    super.destroy();
  }
  protected onPeerOpen() {
    if (this.signalingRetry) clearTimeout(this.signalingRetry);
    this.signalingRetry = undefined;
    this.hasOpened = true;
    this.setStatus("connected");
    this.server.broadcast();
  }
  protected onPeerError(type: string, message: string) {
    if (type !== "unavailable-id") this.fail(message);
    else if (this.hasOpened) this.scheduleReconnect();
    else this.fail("That room code is already in use. Try hosting again.");
  }
  protected scheduleReconnect() {
    if (!this.peer || this.peer.destroyed || this.signalingRetry) return;
    this.setStatus("reconnecting");
    try {
      this.peer?.reconnect();
    } catch {
      /* retry below */
    }
    this.signalingRetry = window.setTimeout(() => {
      this.signalingRetry = undefined;
      this.scheduleReconnect();
    }, 2500);
  }

  private accept(connection: DataConnection) {
    const link = {
      lastSeen: Date.now(),
      close: () => {
        detach();
        connection.close();
      },
    };
    let client:
      | ReturnType<GameServer<LobbySnapshot, CardPack>["connect"]>
      | undefined;
    const detach = () => {
      if (this.connections.get(connection.peer) !== link) return;
      this.connections.delete(connection.peer);
      client?.disconnect();
    };
    connection.on("open", () => {
      if (!this.peer || client) return;
      this.connections.get(connection.peer)?.close();
      this.connections.set(connection.peer, link);
      link.lastSeen = Date.now();
      client = this.server.connect({
        send: (event) => {
          if (connection.open) connection.send(event);
        },
        close: () => {
          detach();
          connection.close({ flush: true });
        },
      });
    });
    connection.on("data", (data) => {
      if (this.connections.get(connection.peer) !== link) return;
      link.lastSeen = Date.now();
      client?.receive(data);
    });
    connection.on("close", detach);
    connection.on("error", link.close);
  }

  private tick() {
    const now = Date.now();
    for (const link of this.connections.values()) {
      if (now - link.lastSeen > 20_000) link.close();
    }
    this.server.tick();
  }
}
