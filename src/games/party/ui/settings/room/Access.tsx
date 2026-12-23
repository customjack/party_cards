import type { GameSettings } from "../../../engine/types";
import type { RoomFields } from "../sections";
import { NumberField, Toggle } from "../Fields";

export function Access({ settings, set }: RoomFields) {
  return (
    <>
      <section className="rule-group">
        <h3>Players</h3>
        <div className="rule-fields">
          <label className="field">
            <span>Settings name</span>
            <input
              value={settings.name}
              onChange={(event) => set("name", event.target.value.slice(0, 60))}
            />
          </label>
          <NumberField
            label="Maximum players"
            value={settings.maxPlayers}
            min={2}
            onChange={(value) => set("maxPlayers", Math.max(2, value))}
          />
          <label className="mini-field">
            <span>When a player cannot join</span>
            <select
              disabled={!settings.allowSpectators}
              value={
                settings.allowSpectators ? settings.fullRoomFallback : "reject"
              }
              onChange={(event) =>
                set(
                  "fullRoomFallback",
                  event.target.value as GameSettings["fullRoomFallback"],
                )
              }
            >
              <option value="spectator">Join as spectator</option>
              <option value="reject">Reject connection</option>
            </select>
          </label>
        </div>
        <Toggle
          label="Allow players to join active games"
          hint="Late players enter at the next hand."
          checked={settings.lateJoin}
          onChange={(value) => set("lateJoin", value)}
        />
      </section>
      <section className="rule-group">
        <h3>Spectators</h3>
        <Toggle
          label="Allow spectators"
          checked={settings.allowSpectators}
          onChange={(value) => set("allowSpectators", value)}
        />
        {settings.allowSpectators && (
          <div className="rule-children">
            <NumberField
              label="Maximum spectators"
              value={settings.maxSpectators}
              onChange={(value) =>
                set("maxSpectators", Math.max(0, Math.floor(value)))
              }
            />
            <Toggle
              label="Allow spectators to react"
              checked={settings.allowSpectatorReactions}
              onChange={(value) => set("allowSpectatorReactions", value)}
            />
          </div>
        )}
      </section>
    </>
  );
}
