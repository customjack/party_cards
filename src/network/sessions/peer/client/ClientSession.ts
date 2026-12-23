import type { EngineState } from "../../../../games/engines/GameEngine";
import { devClientsEnabled } from "../../../devMode";
import {
  cachedImage,
  cacheImage,
  validImageData,
} from "../../../../services/images";
import type { DataConnection } from "peerjs";
import type { ProfilePayload } from "../../../../shared/players";
import type { HostEvent } from "../../../../protocol/events";
import { commands, type CommandMessage } from "../../../../protocol/commands";
import { isProfile } from "../../../../protocol/commands/validation";
import { PeerSession } from "../PeerSession";
import { PREFIX, getResumeToken, makeClientId } from "../../../identity";

export class ClientSession extends PeerSession<EngineState> {
  private imageLoads = new Map<string, Promise<string | undefined>>();
  private pendingImages = new Map<
    string,
    {
      resolve: (data: string) => void;
      reject: (error: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();
  override getImage(imageId: string): Promise<string | undefined> {
    const existing = this.imageLoads.get(imageId);
    if (existing) return existing;
    const load = (async () => {
      const cached = await cachedImage(imageId);
      if (cached) return cached;
      return new Promise<string>((resolve, reject) => {
        const timer = setTimeout(() => {
          this.pendingImages.delete(imageId);
          reject(new Error("Image download timed out. Try again."));
        }, 20_000);
        this.pendingImages.set(imageId, { resolve, reject, timer });
        this.sendCommand(commands.requestImage.create({ imageId }));
      });
    })();
    this.imageLoads.set(imageId, load);
    void load.catch(() => this.imageLoads.delete(imageId));
    return load;
  }
  private connection?: DataConnection;
  private readonly roomPeerId: string;
  private readonly profile: ProfilePayload;
  private retry?: number;
  private explicitlyLeft = false;
  private readonly resumeToken: string;
  private lastHostSeen = Date.now();
  private watchdog?: number;
  private wake = () => {
    if (
      typeof document !== "undefined" &&
      document.visibilityState === "hidden"
    )
      return;
    this.checkConnection();
  };
  private checkConnection() {
    if (this.explicitlyLeft) return;
    if (Date.now() - this.lastHostSeen > 20_000) {
      const old = this.connection;
      this.connection = undefined;
      old?.close?.();
      if (!this.peer?.open || this.peer.disconnected) {
        const peer = this.peer;
        this.peer = undefined;
        peer?.destroy();
        this.createPeer();
      }
      this.scheduleReconnect();
    } else if (this.connection?.open) this.sendCommand(commands.ping.create());
    else this.scheduleReconnect();
  }
  private playerId: string;
  private gameId?: string;
  private latest?: EngineState;

  override get snapshot() {
    return this.latest && structuredClone(this.latest);
  }

  override onSnapshot(listener: (state: EngineState) => void) {
    const off = super.onSnapshot(listener);
    // PeerJS can deliver the initial room before React subscribes.
    if (this.latest) listener(structuredClone(this.latest));
    return off;
  }

  constructor(
    code: string,
    profile: ProfilePayload,
    options: { devClient?: boolean } = {},
  ) {
    super();
    this.profile = profile;
    this.roomPeerId = `${PREFIX}${code.trim().toUpperCase()}`;
    this.resumeToken =
      devClientsEnabled && options.devClient
        ? crypto.randomUUID()
        : getResumeToken(code.trim().toUpperCase());
    this.playerId = "";
    this.createPeer();
    this.watchdog = window.setInterval(() => this.checkConnection(), 5000);
    window.addEventListener?.("online", this.wake);
    window.addEventListener?.("pageshow", this.wake);
    if (typeof document !== "undefined")
      document.addEventListener("visibilitychange", this.wake);
  }
  override get localPlayerId() {
    return this.playerId;
  }
  override leave() {
    this.explicitlyLeft = true;
    this.sendCommand(commands.leave.create());
    this.destroy();
  }
  private createPeer() {
    this.lastHostSeen = Date.now();
    this.openPeer(makeClientId());
  }
  protected onPeerOpen() {
    if (!this.explicitlyLeft) this.connect();
  }
  protected onPeerError(type: string, message: string) {
    if (this.explicitlyLeft) return;
    if (type === "peer-unavailable" || type === "webrtc")
      this.scheduleReconnect();
    else this.fail(message);
  }
  private connect() {
    if (this.explicitlyLeft || !this.peer || this.connection) return;
    this.lastHostSeen = Date.now();
    this.setStatus(
      this.connectionState === "connected" ? "connected" : "connecting",
    );
    const connection = this.peer.connect(this.roomPeerId, { reliable: true });
    this.connection = connection;
    connection.on("open", () => {
      if (connection !== this.connection || this.explicitlyLeft) return;
      this.lastHostSeen = Date.now();
      if (this.retry) clearTimeout(this.retry);
      this.retry = undefined;
      this.setStatus("reconnecting");
      this.sendCommand(
        commands.join.create({
          profile: this.profile,
          resumeToken: this.resumeToken,
        }),
      );
      this.sendCommand(commands.requestSnapshot.create());
    });
    connection.on("data", (data) => {
      if (connection !== this.connection || this.explicitlyLeft) return;
      this.lastHostSeen = Date.now();
      const event = data as HostEvent<EngineState>;
      if (event.type === "PONG") return;
      if (event.type === "IMAGE") {
        const pending = this.pendingImages.get(event.payload.imageId);
        if (!pending) return;
        clearTimeout(pending.timer);
        this.pendingImages.delete(event.payload.imageId);
        if (validImageData(event.payload.data)) {
          pending.resolve(event.payload.data);
          void cacheImage(event.payload.imageId, event.payload.data);
        } else pending.reject(new Error("Image unavailable. Try again."));
      } else if (event.type === "SNAPSHOT") {
        const settings = event.payload?.settings;
        const id = settings?.gameId ?? settings?.engineId ?? "";
        if (
          typeof id !== "string" ||
          (this.gameId !== undefined && this.gameId !== id)
        ) {
          this.explicitlyLeft = true;
          this.setStatus("disconnected");
          this.fail("The room changed games. Leave and rejoin to continue.");
          connection.close();
          return;
        }
        this.gameId = id;
        this.latest = event.payload;
        this.setStatus("connected");
        this.emit(event.payload);
      } else if (event.type === "ASSIGNED_PLAYER")
        this.playerId = event.payload.playerId;
      else if (event.type === "KICKED") {
        this.explicitlyLeft = true;
        this.setStatus("disconnected");
        this.fail(event.payload.reason);
        window.setTimeout(() => connection.close(), 0);
      } else {
        this.explicitlyLeft = true;
        this.setStatus("disconnected");
        this.fail(event.payload.reason);
        connection.close?.();
      }
    });
    const lost = () => {
      if (connection !== this.connection) return;
      this.connection = undefined;
      connection.close?.();
      this.scheduleReconnect();
    };
    connection.on("close", lost);
    connection.on("error", lost);
  }
  protected scheduleReconnect() {
    if (this.explicitlyLeft || this.retry) return;
    this.setStatus("reconnecting");
    this.retry = window.setTimeout(() => {
      this.retry = undefined;
      if (!this.peer || this.peer.destroyed) {
        this.createPeer();
        return;
      }
      if (this.peer.disconnected) {
        try {
          this.peer.reconnect();
        } catch {
          this.peer.destroy();
          this.createPeer();
        }
        this.scheduleReconnect();
        return;
      }
      if (this.peer.open) this.connect();
      if (!this.connection?.open) this.scheduleReconnect();
    }, 1800);
  }
  sendCommand(command: CommandMessage) {
    if (
      command.type === commands.updateProfile.type &&
      isProfile(command.payload)
    )
      Object.assign(this.profile, command.payload);
    if (this.connection?.open) this.connection.send(command);
  }
  override destroy() {
    this.explicitlyLeft = true;
    clearInterval(this.watchdog);
    window.removeEventListener?.("online", this.wake);
    window.removeEventListener?.("pageshow", this.wake);
    if (typeof document !== "undefined")
      document.removeEventListener("visibilitychange", this.wake);
    for (const pending of this.pendingImages.values()) {
      clearTimeout(pending.timer);
      pending.reject(new Error("Room closed."));
    }
    this.latest = undefined;
    this.pendingImages.clear();
    this.imageLoads.clear();
    if (this.retry) clearTimeout(this.retry);
    super.destroy();
  }
}
