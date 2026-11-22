import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { SlidersHorizontal, X } from "lucide-react";

type Preferences = { cinematic: boolean; cardSize: string };
const Context = createContext<{
  preferences: Preferences;
  update: (change: Partial<Preferences>) => void;
} | null>(null);

export function PersonalSettingsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [preferences, setPreferences] = useState<Preferences>(() => {
    const fallback = window.matchMedia("(max-width: 560px)").matches
      ? "compact"
      : "standard";
    try {
      const size = localStorage.getItem("party-cards-hand-density");
      return {
        cinematic: localStorage.getItem("party-cards-cinematic") === "true",
        cardSize: ["compact", "standard", "large"].includes(size ?? "")
          ? size!
          : fallback,
      };
    } catch {
      return { cinematic: false, cardSize: fallback };
    }
  });
  const update = (change: Partial<Preferences>) => {
    setPreferences((current) => ({ ...current, ...change }));
    try {
      if (change.cinematic !== undefined)
        localStorage.setItem("party-cards-cinematic", String(change.cinematic));
      if (change.cardSize !== undefined)
        localStorage.setItem("party-cards-hand-density", change.cardSize);
    } catch {
      /* Preferences still work for this visit. */
    }
  };
  return (
    <Context.Provider value={{ preferences, update }}>
      {children}
      <PersonalSettingsButton />
    </Context.Provider>
  );
}
export function usePersonalSettings() {
  const value = useContext(Context);
  if (!value) throw new Error("Personal settings require their provider.");
  return value;
}
function PersonalSettingsButton() {
  const { preferences, update } = usePersonalSettings();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="personal-settings-trigger"
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
      >
        <SlidersHorizontal size={18} /> Personal settings
      </button>
      <dialog
        ref={dialog}
        className="personal-settings-dialog"
        aria-label="Personal settings"
      >
        <div className="reaction-picker-heading">
          <h2>Personal settings</h2>
          <button
            type="button"
            className="button secondary compact"
            aria-label="Close personal settings"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>Only affects your view on this device.</p>
        <label className="toggle-row">
          <span>
            <b>Cinematic mode</b>
            <small>
              Fit the game into one screen for a TV or shared display. Crowded
              games use smaller text.
            </small>
          </span>
          <input
            type="checkbox"
            checked={preferences.cinematic}
            onChange={(event) => update({ cinematic: event.target.checked })}
          />
        </label>
        <label className="field">
          <span>Card size</span>
          <select
            value={preferences.cardSize}
            onChange={(event) => update({ cardSize: event.target.value })}
          >
            <option value="compact">Compact</option>
            <option value="standard">Standard</option>
            <option value="large">Large</option>
          </select>
        </label>
      </dialog>
    </>
  );
}
