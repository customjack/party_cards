import { TopBar } from "./ui/layout/TopBar";
import { ArrowRight, Gamepad2, PackagePlus, Radio } from "lucide-react";
import { useEffect, useState, type ComponentType } from "react";
import { JoinCard } from "./ui/lobby/JoinCard";
import { ClientSession } from "./network/session";
import type { GameCatalog } from "./ui/application/GameCatalog";
import type { BackProps } from "./ui/application/GameApplication";
import type { ActiveRoom } from "./ui/application/RoomScreen";

export default function App({ catalog }: { catalog: GameCatalog }) {
  const installed = catalog.all();
  const [id, setId] = useState(installed[0]?.id);
  const [room, setRoom] = useState<ActiveRoom>();
  const [Editor, setEditor] = useState<ComponentType<BackProps>>();
  const [joining, setJoining] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!room?.hosted) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [room]);
  if (!id) return <p>No games installed.</p>;
  const game = catalog.get(id);
  const { Heading, Artwork } = game;
  const open = async (target: "host" | "editor") => {
    setBusy(true);
    setError("");
    try {
      if (target === "host")
        setRoom(
          await game.host({
            name: "Host",
            avatar: "✦",
            avatarColor: "#ffc83d",
            spectator: false,
          }),
        );
      else if (game.editor) {
        const Screen = await game.editor.open();
        setEditor(() => Screen);
      }
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to load the game.",
      );
    } finally {
      setBusy(false);
    }
  };
  const leave = () => {
    if (
      room?.hosted &&
      !confirm(
        "Close this room and leave? You are the host, so everyone will lose their connection to this game.",
      )
    )
      return;
    room?.leave();
    setRoom(undefined);
    setJoining(false);
  };
  if (room && !room.hosted) return <room.Screen onLeave={leave} />;
  if (room || Editor || joining)
    return (
      <game.Frame>
        {room ? (
          <room.Screen onLeave={leave} />
        ) : Editor ? (
          <Editor onBack={() => setEditor(undefined)} />
        ) : (
          <JoinCard
            onBack={() => setJoining(false)}
            onJoin={(code, name, avatar, avatarColor, spectator, devClient) => {
              const client = new ClientSession(
                code,
                { name, avatar, avatarColor, spectator },
                { devClient },
              );
              setRoom(catalog.join(client, game.Frame));
            }}
          />
        )}
      </game.Frame>
    );
  return (
    <game.Frame>
      <main className={["home-page", game.homeClass].filter(Boolean).join(" ")}>
        <TopBar />
        <section className="home-hero">
          <div className="hero-copy">
            {Heading ? <Heading /> : <h1>{game.title}</h1>}
            {installed.length > 1 && (
              <label className="field">
                Game
                <select
                  disabled={busy}
                  value={id}
                  onChange={(e) => {
                    setId(e.target.value);
                    setError("");
                  }}
                >
                  {installed.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="home-actions">
              <button
                className="action-card host-action"
                disabled={busy}
                onClick={() => open("host")}
              >
                <span className="action-icon">
                  <Radio />
                </span>
                <span>
                  <b>Host a game</b>
                  <small>Create a room and tune it in the lobby.</small>
                </span>
                <ArrowRight />
              </button>
              <button
                className="action-card"
                disabled={busy}
                onClick={() => setJoining(true)}
              >
                <span className="action-icon">
                  <Gamepad2 />
                </span>
                <span>
                  <b>Join a game</b>
                  <small>Enter a six-character room code.</small>
                </span>
                <ArrowRight />
              </button>
              {game.editor && (
                <button
                  className="action-card"
                  disabled={busy}
                  onClick={() => open("editor")}
                >
                  <span className="action-icon">
                    <PackagePlus />
                  </span>
                  <span>
                    <b>Editor</b>
                    <small>{game.editor.description}</small>
                  </span>
                  <ArrowRight />
                </button>
              )}
            </div>
          </div>
          {Artwork && <Artwork />}
        </section>
      </main>
    </game.Frame>
  );
}
