import { GameCatalog } from "../ui/application/GameCatalog";
import { partyPlugin } from "./party/plugin";

// Older rooms predate game IDs and used the Party Cards snapshot format.
export const games = new GameCatalog(partyPlugin.id).register(partyPlugin);
