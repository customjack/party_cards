import { usePersonalSettings } from "../../personal/PersonalSettings";
export function useCardDensity() {
  const { preferences, update } = usePersonalSettings();
  return {
    handDensity: preferences.cardSize,
    changeDensity: (cardSize: string) => update({ cardSize }),
  };
}
