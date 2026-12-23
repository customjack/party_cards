export const PACK_KEY = "party-cards-packs-v1";

export const read = <T>(key: string): T[] => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

export const write = <T>(key: string, values: T[]) =>
  localStorage.setItem(key, JSON.stringify(values));
