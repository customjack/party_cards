import { ArrowLeft } from "lucide-react";
import { createContext, useContext, type ReactNode } from "react";
import type { ComponentType } from "react";
export const TopBarAction = createContext<ComponentType | undefined>(undefined);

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
  const Action = useContext(TopBarAction);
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
      {Action && <Action />}
    </header>
  );
}
