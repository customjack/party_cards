import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { PersonalSettingsButton } from "../personal/PersonalSettings";

export function TopBar({
  onBack,
  children,
  onHome,
}: {
  onBack?: () => void;
  children?: ReactNode;
  onHome?: () => void;
}) {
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
          PARTY CARDS
        </button>
      ) : (
        <span className="brand">PARTY CARDS</span>
      )}
      {children}
      <PersonalSettingsButton />
    </header>
  );
}
