import { AvatarGlyph } from "../profile/AvatarGlyph";
import { useEffect, useState } from "react";
import { AVATARS, NAME_MAX_LENGTH, type Player } from "../../shared/players";

export function LobbyProfileEditor({
  player,
  canChangeRole,
  roleError,
  onChange,
}: {
  player: Player;
  canChangeRole: boolean;
  roleError: string | null;
  onChange: (changes: Partial<Player>) => void;
}) {
  const [name, setName] = useState(player.name);
  useEffect(() => setName(player.name), [player.name]);

  const normalizedName = () =>
    name.trim().slice(0, NAME_MAX_LENGTH) || "Player";
  const commitName = () => {
    const next = normalizedName();
    setName(next);
    if (next !== player.name) onChange({ name: next });
  };

  return (
    <section className="panel profile-panel">
      <span className="eyebrow">YOUR PROFILE</span>
      <input
        maxLength={NAME_MAX_LENGTH}
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={commitName}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <div className="mini-avatar-picker">
        {AVATARS.map((avatar) => (
          <button
            className={`avatar ${avatar === player.avatar ? "selected" : ""}`}
            style={{ backgroundColor: player.avatarColor }}
            onClick={() => onChange({ name: normalizedName(), avatar })}
            key={avatar}
          >
            <AvatarGlyph name={avatar} />
          </button>
        ))}
      </div>
      <label className="color-field compact-color-field">
        Icon color
        <input
          type="color"
          value={player.avatarColor}
          onChange={(event) =>
            onChange({
              name: normalizedName(),
              avatarColor: event.target.value,
            })
          }
        />
      </label>
      {canChangeRole && (
        <button
          className="text-button"
          disabled={Boolean(roleError)}
          title={roleError ?? undefined}
          onClick={() =>
            onChange({
              name: normalizedName(),
              spectator: !player.spectator,
            })
          }
        >
          {player.spectator ? "Join as player" : "Switch to spectator"}
        </button>
      )}
    </section>
  );
}
