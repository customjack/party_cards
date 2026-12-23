// Public storage API; repositories own persistence, normalizers own compatibility.
export { Repository } from "./storage/repositories/Repository";
export { SettingsRepository } from "./storage/repositories/settings/SettingsRepository";
export { downloadJson, readJson } from "./storage/jsonFiles";
