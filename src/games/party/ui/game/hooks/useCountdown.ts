import { useEffect, useState } from "react";
import { type LobbySnapshot } from "../../../../../engines/cards/party/types";
import { timerSeconds } from "../../../../../engines/clock/timer";

export function useCountdown(snapshot: LobbySnapshot) {
  const [offset, setOffset] = useState(snapshot.serverTime - Date.now()),
    [now, setNow] = useState(Date.now());
  useEffect(
    () =>
      setOffset((old) => old * 0.7 + (snapshot.serverTime - Date.now()) * 0.3),
    [snapshot.serverTime],
  );
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  return timerSeconds(snapshot, now + offset);
}
