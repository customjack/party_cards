import { ArrowRight, Gamepad2, PackagePlus, Radio } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Editor } from "./components/Editor";
import { JoinCard, Lobby } from "./components/Lobby";
import type { Avatar } from "./domain/types";
import { ClientSession, HostSession } from "./network/session";
import { PackRepository, SettingsRepository } from "./services/storage";
type Screen = "home" | "join" | "editor" | "lobby";
export default function App() {
  const packs = useMemo(() => new PackRepository(), []),
    settings = useMemo(() => new SettingsRepository(), []),
    [screen, setScreen] = useState<Screen>("home"),
    [session, setSession] = useState<HostSession | ClientSession>(),
    [isHost, setIsHost] = useState(false),
    [packsReady, setPacksReady] = useState(false),
    [storageError, setStorageError] = useState("");
  useEffect(() => {
    let active = true;
    packs
      .load()
      .then(() => {
        if (active) setPacksReady(true);
      })
      .catch(() => {
        if (active)
          setStorageError(
            "Card storage could not be opened. Allow browser storage for this site, then reload.",
          );
      });
    return () => {
      active = false;
    };
  }, [packs]);
  useEffect(() => {
    if (!(session instanceof HostSession)) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers need returnValue; the browser supplies the dialog text.
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [session]);
  const leave = () => {
    if (
      session instanceof HostSession &&
      !confirm(
        "Close this room and leave? You are the host, so everyone will lose their connection to this game.",
      )
    )
      return;
    if (session instanceof ClientSession) session.leave();
    else session?.destroy();
    setSession(undefined);
    setScreen("home");
  };
  const host = () => {
    const next = new HostSession(
      { name: "Host", avatar: "✦", avatarColor: "#ffc83d", spectator: false },
      structuredClone(settings.all()[0]),
      packs.all(),
    );
    setSession(next);
    setIsHost(true);
    setScreen("lobby");
  };
  const join = (
    code: string,
    name: string,
    avatar: Avatar,
    avatarColor: string,
    spectator: boolean,
    devClient: boolean,
  ) => {
    const next = new ClientSession(
      code,
      {
        name,
        avatar,
        avatarColor,
        spectator,
      },
      { devClient },
    );
    setSession(next);
    setIsHost(false);
    setScreen("lobby");
  };
  if (!packsReady)
    return (
      <main className="center-page">
        <p>{storageError || "Loading card packs…"}</p>
        {storageError && (
          <button
            className="button secondary"
            onClick={() => location.reload()}
          >
            Reload
          </button>
        )}
      </main>
    );
  if (screen === "editor")
    return (
      <Editor
        packsRepo={packs}
        settingsRepo={settings}
        onBack={() => setScreen("home")}
      />
    );
  if (screen === "join")
    return <JoinCard onBack={() => setScreen("home")} onJoin={join} />;
  if (screen === "lobby" && session)
    return (
      <Lobby
        session={session}
        isHost={isHost}
        packs={packs.all()}
        settingsRepo={settings}
        onLeave={leave}
      />
    );
  return (
    <main className="home-page cards-home">
      <nav>
        <a className="brand">PARTY CARDS</a>
      </nav>
      <section className="home-hero">
        <div className="hero-copy">
          <h1>
            PARTY
            <br />
            <em>CARDS</em>
          </h1>
          <div className="home-actions">
            <button className="action-card host-action" onClick={host}>
              <span className="action-icon">
                <Radio />
              </span>
              <span>
                <b>Host a game</b>
                <small>Create a room and tune it in the lobby.</small>
              </span>
              <ArrowRight />
            </button>
            <button className="action-card" onClick={() => setScreen("join")}>
              <span className="action-icon">
                <Gamepad2 />
              </span>
              <span>
                <b>Join a game</b>
                <small>Enter a six-character room code.</small>
              </span>
              <ArrowRight />
            </button>
            <button className="action-card" onClick={() => setScreen("editor")}>
              <span className="action-icon">
                <PackagePlus />
              </span>
              <span>
                <b>Editor</b>
                <small>Manage card packs and saved game rules.</small>
              </span>
              <ArrowRight />
            </button>
          </div>
        </div>
        <div className="hero-art card-hero" aria-hidden="true">
          <div className="demo-black">My foolproof plan begins with ____.</div>
          <div className="demo-white">
            three raccoons with a business license
          </div>
        </div>
      </section>
    </main>
  );
}
