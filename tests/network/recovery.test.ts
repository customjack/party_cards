import { partyActions } from "../../src/games/party/commands/PlayerActions";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClientSession } from "../../src/network/session";
const mock = vi.hoisted(() => ({
  devEnabled: false,
  peers: [] as any[],
  connections: [] as any[],
}));
vi.mock("../../src/network/devMode", () => ({
  get devClientsEnabled() {
    return mock.devEnabled;
  },
}));
vi.mock("../../src/network/sessions/peer/peerConfig", () => ({
  getPeerOptions: () => ({}),
}));
vi.mock("peerjs", () => ({
  default: class {
    events = new Map<string, (...args: any[]) => void>();
    open = true;
    destroyed = false;
    disconnected = false;
    constructor() {
      mock.peers.push(this);
    }
    on(name: string, cb: (...args: any[]) => void) {
      this.events.set(name, cb);
    }
    reconnect() {
      this.disconnected = false;
      this.events.get("open")?.();
    }
    destroy() {
      this.destroyed = true;
    }
    connect() {
      const events = new Map<string, (...args: any[]) => void>();
      const connection = {
        open: false,
        events,
        send: vi.fn(),
        on: (name: string, cb: (...args: any[]) => void) =>
          events.set(name, cb),
        close: vi.fn(() => {
          connection.open = false;
          events.get("close")?.();
        }),
      };
      mock.connections.push(connection);
      return connection;
    }
  },
}));
const clients: ClientSession[] = [];
let browser: EventTarget;
let page: EventTarget & { visibilityState: string };
let saved: Map<string, string>;
beforeEach(() => {
  vi.useFakeTimers();
  mock.devEnabled = false;
  mock.peers.length = mock.connections.length = 0;
  saved = new Map();
  const storage = {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem: (k: string, v: string) => saved.set(k, v),
  };
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("sessionStorage", { getItem: () => null, setItem: vi.fn() });
  browser = new EventTarget();
  vi.stubGlobal("window", {
    setTimeout,
    setInterval,
    addEventListener: browser.addEventListener.bind(browser),
    removeEventListener: browser.removeEventListener.bind(browser),
  });
  page = Object.assign(new EventTarget(), { visibilityState: "visible" });
  vi.stubGlobal("document", page);
});
afterEach(() => {
  clients.forEach((c) => c.destroy());
  clients.length = 0;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
function create(room = "ABCDEF", devClient = false) {
  const client = new ClientSession(
    room,
    {
      name: "Phone",
      avatar: "✦",
      avatarColor: "#ffc83d",
      spectator: false,
    },
    { devClient },
  );
  clients.push(client);
  mock.peers.at(-1).events.get("open")();
  return client;
}
function open() {
  const c = mock.connections.at(-1);
  c.open = true;
  c.events.get("open")();
  return c;
}
const token = (c: any) =>
  c.send.mock.calls.find(([e]: any[]) => e.type === "JOIN")[0].payload
    .resumeToken;
function ready(c: any, id = "seat") {
  c.events.get("data")({ type: "ASSIGNED_PLAYER", payload: { playerId: id } });
  c.events.get("data")({ type: "SNAPSHOT", payload: {} });
}
describe("browser reconnect lifecycle", () => {
  it("persists identity across tabs/reloads and isolates room tokens", () => {
    create();
    const first = open();
    create();
    const second = open();
    create("OTHER1");
    const other = open();
    expect(token(first)).toBe(token(second));
    expect(token(first)).not.toBe(token(other));
  });
  it("migrates legacy tab tokens and tolerates blocked storage", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => "legacy",
      setItem: vi.fn(),
    });
    create();
    expect(token(open())).toBe("legacy");
    expect(saved.get("party-cards-seat-ABCDEF")).toBe("legacy");
    const blocked = {
      getItem: () => {
        throw Error("blocked");
      },
      setItem: () => {
        throw Error("blocked");
      },
    };
    vi.stubGlobal("localStorage", blocked);
    vi.stubGlobal("sessionStorage", blocked);
    expect(() => create()).not.toThrow();
    expect(token(open())).toBeTruthy();
  });
  it("does not report connected until fresh host state arrives", () => {
    const client = create();
    const statuses: string[] = [];
    client.onStatus((s) => statuses.push(s));
    const c = open();
    expect(statuses.at(-1)).not.toBe("connected");
    ready(c);
    expect(statuses.at(-1)).toBe("connected");
  });
  it("keeps healthy connections alive through heartbeat acknowledgements", () => {
    create();
    const c = open();
    ready(c);
    for (let i = 0; i < 24; i++) {
      vi.advanceTimersByTime(5000);
      expect(c.send).toHaveBeenCalledWith({ type: "PING" });
      c.events.get("data")({ type: "PONG" });
    }
    expect(mock.connections).toHaveLength(1);
    expect(c.close).not.toHaveBeenCalled();
  });
  it("recovers a silently dead channel and ignores all late events from it", () => {
    const client = create();
    const old = open();
    ready(old);
    vi.advanceTimersByTime(27_000);
    expect(old.close).toHaveBeenCalled();
    const next = open();
    ready(next, "restored");
    expect(token(next)).toBe(token(old));
    old.events.get("data")({ type: "KICKED", payload: { reason: "late" } });
    old.events.get("data")({
      type: "ASSIGNED_PLAYER",
      payload: { playerId: "wrong" },
    });
    old.events.get("close")();
    old.events.get("error")();
    expect(client.localPlayerId).toBe("restored");
    vi.advanceTimersByTime(2000);
    expect(mock.connections).toHaveLength(2);
  });
  it.each(["visibilitychange", "pageshow", "online"])(
    "checks stale connections on %s after a suspended browser wakes",
    (event) => {
      create();
      const old = open();
      ready(old);
      vi.setSystemTime(Date.now() + 120_000);
      (event === "visibilitychange" ? page : browser).dispatchEvent(
        new Event(event),
      );
      expect(old.close).toHaveBeenCalled();
      vi.advanceTimersByTime(1800);
      expect(mock.connections).toHaveLength(2);
      expect(token(open())).toBe(token(old));
    },
  );
  it("bounds connection attempts instead of opening a new channel every retry tick", () => {
    create();
    vi.advanceTimersByTime(15_000);
    expect(mock.connections).toHaveLength(1);
    vi.advanceTimersByTime(12_000);
    expect(mock.connections).toHaveLength(2);
  });
  it.each(["KICKED", "REJECTED"])("does not retry after %s", (type) => {
    create();
    const c = open();
    c.events.get("data")({ type, payload: { reason: "Removed" } });
    vi.advanceTimersByTime(60_000);
    browser.dispatchEvent(new Event("online"));
    expect(mock.connections).toHaveLength(1);
  });
  it("cleans up timers and wake listeners when destroyed", () => {
    const client = create();
    open();
    client.destroy();
    browser.dispatchEvent(new Event("online"));
    page.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(120_000);
    expect(mock.connections).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

it("rebuilds stalled signaling and ignores errors from the retired peer", () => {
  create();
  const oldPeer = mock.peers[0];
  oldPeer.open = false;
  oldPeer.disconnected = true;
  // Simulate a browser/network stack whose signaling reconnect never completes.
  oldPeer.reconnect = () => {};
  vi.advanceTimersByTime(26_000);
  expect(oldPeer.destroyed).toBe(true);
  expect(mock.peers).toHaveLength(2);
  mock.peers[1].events.get("open")();
  const next = open();
  ready(next);
  oldPeer.events.get("error")({ type: "network" });
  oldPeer.events.get("open")();
  vi.advanceTimersByTime(2000);
  expect(mock.connections).toHaveLength(2);
});

it("isolates dev clients without overwriting normal recovery tokens, and retains identity on reconnect", () => {
  mock.devEnabled = true;
  create();
  const normal = open();
  const normalToken = token(normal);
  create("ABCDEF", true);
  const first = open();
  ready(first);
  create("ABCDEF", true);
  const second = open();
  ready(second);
  expect(token(first)).not.toBe(token(second));
  expect(token(first)).not.toBe(normalToken);
  expect(saved.get("party-cards-seat-ABCDEF")).toBe(normalToken);
  second.close();
  vi.advanceTimersByTime(1800);
  expect(token(open())).toBe(token(second));
});

it("ignores dev-client requests when the local environment flag is disabled", () => {
  create();
  const normal = open();
  create("ABCDEF", true);
  const requested = open();
  expect(token(requested)).toBe(token(normal));
});

it("sends local player actions without putting the seat ID in the command", () => {
  const client = create();
  const connection = open();
  ready(connection);
  connection.send.mockClear();
  partyActions(client).submitCards(["card"], { card: "answer" });
  partyActions(client).chooseWinner("winner");
  expect(connection.send.mock.calls).toEqual([
    [
      {
        type: "SUBMIT_CARDS",
        payload: { cardIds: ["card"], blankAnswers: { card: "answer" } },
      },
    ],
    [{ type: "CHOOSE_WINNER", payload: { playerId: "winner" } }],
  ]);
});

it("ignores late peer callbacks after leaving", () => {
  const client = create();
  const peer = mock.peers[0];
  const error = vi.fn();
  client.onError(error);
  client.leave();
  peer.events.get("open")();
  peer.events.get("error")({ type: "invalid-id", message: "late error" });
  peer.events.get("disconnected")();
  vi.advanceTimersByTime(5000);
  expect(error).not.toHaveBeenCalled();
  expect(mock.connections).toHaveLength(1);
});

it("keeps a joined client on the same game across snapshots", () => {
  const client = create();
  const c = open();
  const receive = c.events.get("data");
  const seen = vi.fn(),
    error = vi.fn();
  client.onSnapshot(seen);
  client.onError(error);
  receive({ type: "SNAPSHOT", payload: { settings: { gameId: "puzzle" } } });
  receive({ type: "SNAPSHOT", payload: { settings: { gameId: "party" } } });
  expect(seen).toHaveBeenCalledOnce();
  expect(error).toHaveBeenCalledWith(expect.stringContaining("changed games"));
  expect(c.close).toHaveBeenCalled();
});

it("replays the initial game snapshot to a late screen without sharing mutable settings", () => {
  const client = create();
  const connection = open();
  connection.events.get("data")({
    type: "SNAPSHOT",
    payload: { settings: { gameId: "other", schemaVersion: 2 } },
  });
  const listener = vi.fn();
  const unsubscribe = client.onSnapshot(listener);
  expect(listener).toHaveBeenCalledOnce();
  listener.mock.calls[0][0].settings.gameId = "edited";
  expect(client.snapshot?.settings.gameId).toBe("other");
  unsubscribe();
});
