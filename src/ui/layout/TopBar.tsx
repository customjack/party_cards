import { ArrowLeft } from "lucide-react";
import { createContext, useContext, type ReactNode } from "react";
import { PersonalSettingsButton } from "../personal/PersonalSettings";

export const GameTitle = createContext("Games");

export function TopBar({
  onBack,
  children,
  onHome,
}: {
  onBack?: () => void;
  children?: ReactNode;
  onHome?: () => void;
}) {
  const title = useContext(GameTitle).toUpperCase();
  return (
    <header className="topbar">
      {onBack && (
        <button
          type="button"
          className="icon-button"
          aria-label="Back"
          onClick={onBack}
        >
          <ArrowLeft />
        </button>
      )}
      {onHome ? (
        <button type="button" className="brand" onClick={onHome}>
          {title}
        </button>
      ) : (
        <span className="brand">{title}</span>
      )}
      {children}
      <PersonalSettingsButton />
    </header>
  );
}
