import { TopBar } from "../layout/TopBar";
import { devClientsEnabled } from "../../network/devMode";
import { AvatarGlyph } from "../profile/AvatarGlyph";
import { useState } from "react";
import { AVATARS, NAME_MAX_LENGTH, type Avatar } from "../../shared/players";

export function JoinCard({
  onBack,
  onJoin,
}: {
  onBack: () => void;
  onJoin: (
    code: string,
    name: string,
    avatar: Avatar,
    color: string,
    spectator: boolean,
    devClient: boolean,
  ) => void;
}) {
  const [devClient, setDevClient] = useState(devClientsEnabled);
  const [code, setCode] = useState("");
  const [profile, setProfile] = useState({
    name: "",
    avatar: "✦",
    avatarColor: "#ffc83d",
    spectator: false,
  });
  return (
    <main className="center-page join-page">
      <TopBar onBack={onBack} />
      <div className="center-content">
        <section className="join-card panel">
          <span className="eyebrow">JOIN A ROOM</span>
          <h1>Enter the code</h1>
          <label className="field">
            <span>Room code</span>
            <input
              className="code-input"
              value={code}
              maxLength={6}
              autoFocus
              onChange={(event) =>
                setCode(
                  event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
                )
              }
            />
          </label>
          <label className="field">
            <span>Your display name</span>
            <input
              value={profile.name}
              maxLength={NAME_MAX_LENGTH}
              onChange={(event) =>
                setProfile({ ...profile, name: event.target.value })
              }
            />
          </label>
          <div className="field">
            <span>Choose your icon</span>
            <div className="avatar-picker">
              {AVATARS.map((avatar) => (
                <button
                  type="button"
                  className={`avatar ${avatar === profile.avatar ? "selected" : ""}`}
                  style={{ backgroundColor: profile.avatarColor }}
                  onClick={() => setProfile({ ...profile, avatar })}
                  key={avatar}
                >
                  <AvatarGlyph name={avatar} />
                </button>
              ))}
            </div>
          </div>
          <label className="field color-field">
            <span>Icon color</span>
            <input
              type="color"
              value={profile.avatarColor}
              onChange={(event) =>
                setProfile({ ...profile, avatarColor: event.target.value })
              }
            />
          </label>
          <label className="toggle-row spectator-toggle">
            <span>
              <b>Join as spectator</b>
              <small>Watch the game without taking a player seat.</small>
            </span>
            <input
              type="checkbox"
              checked={profile.spectator}
              onChange={(event) =>
                setProfile({ ...profile, spectator: event.target.checked })
              }
            />
          </label>
          {devClientsEnabled && (
            <label className="toggle-row">
              <span>
                <b>Dev client</b>
                <small>
                  Use a separate test seat. Reloading starts a new test client.
                </small>
              </span>
              <input
                type="checkbox"
                checked={devClient}
                onChange={(event) => setDevClient(event.target.checked)}
              />
            </label>
          )}
          <button
            className="button primary big full"
            disabled={code.length !== 6 || !profile.name.trim()}
            onClick={() =>
              onJoin(
                code,
                profile.name,
                profile.avatar,
                profile.avatarColor,
                profile.spectator,
                devClientsEnabled && devClient,
              )
            }
          >
            Join game
          </button>
        </section>
      </div>
    </main>
  );
}
