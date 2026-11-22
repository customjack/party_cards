export const PREFIX = "party-cards-",
  RECONNECT_GRACE_MS = 60_000;

export const makeCode = () =>
  Array.from(
    { length: 6 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)],
  ).join("");

export const makeClientId = () => `${PREFIX}connection-${crypto.randomUUID()}`;

export const getResumeToken = (room: string) => {
  const key = `party-cards-seat-${room}`;
  let token: string | null = null;
  try {
    token = localStorage.getItem(key);
  } catch {
    /* Storage unavailable. */
  }
  try {
    token ??= sessionStorage.getItem(key);
  } catch {
    /* Storage unavailable. */
  }
  token ??= crypto.randomUUID();
  try {
    localStorage.setItem(key, token);
  } catch {
    /* Keep tab fallback. */
  }
  try {
    sessionStorage.setItem(key, token);
  } catch {
    /* Keep in memory. */
  }
  return token;
};
