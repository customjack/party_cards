import { GameCatalog } from "./ui/application/GameCatalog";
import { partyApplication } from "./games/party/application";
import { PersonalSettingsProvider } from "./ui/personal/PersonalSettings";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/index.css";

const games = new GameCatalog(partyApplication.id).register(partyApplication);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PersonalSettingsProvider>
      <App catalog={games} />
    </PersonalSettingsProvider>
  </StrictMode>,
);
