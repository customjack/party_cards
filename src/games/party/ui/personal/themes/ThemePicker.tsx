import { Check } from "lucide-react";
import { themeIds, themes, type Theme } from "./catalog";
import { Landscape } from "./Landscape";

export function ThemePicker({
  theme,
  motion,
  onTheme,
  onMotion,
}: {
  theme: Theme;
  motion: boolean;
  onTheme: (theme: Theme) => void;
  onMotion: (enabled: boolean) => void;
}) {
  const effect = themes[theme].motion;
  return (
    <>
      <fieldset className="theme-picker">
        <legend>Theme</legend>
        <div className="theme-choices">
          {themeIds.map((id) => (
            <label key={id}>
              <input
                type="radio"
                name="party-theme"
                checked={id === theme}
                onChange={() => onTheme(id)}
              />
              <span
                className="theme-swatch"
                data-party-theme={id}
                aria-hidden="true"
              >
                <Landscape theme={id} />
              </span>
              <span className="theme-name">
                {themes[id].label}
                {theme === id && <Check size={15} aria-hidden="true" />}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {effect && (
        <label className="toggle-row theme-motion">
          <span>
            <b>Background motion</b>
            <small>{effect}</small>
          </span>
          <input
            type="checkbox"
            checked={motion}
            onChange={(e) => onMotion(e.target.checked)}
          />
        </label>
      )}
      {effect && (
        <p className="reduced-motion-note">
          Background motion is off because your device prefers reduced motion.
        </p>
      )}
    </>
  );
}
