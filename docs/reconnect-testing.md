# Connection recovery verification

Run `npm test` for the full suite, or `npx vitest run tests/network/session.test.ts tests/network/recovery.test.ts` for host and client recovery tests.

The tests use a simulated PeerJS transport, fake clocks, browser lifecycle events, and browser storage. They cover:

- Private recovery tokens persisted per room, migration from session storage, and blocked storage fallbacks.
- Recovery while the old channel still reports open, repeated recovery, and delayed events from retired channels.
- Silence detection, responsive heartbeats, bounded connection attempts, and rebuilding stalled signaling.
- Returning via visibilitychange, pageshow, or online after suspended timers.
- Preserving hands, submitted cards, discards, reactions, scores, and game history.
- Host reassignment into connected or disconnected seats, revoking the previous owner's access, and reconnecting after reassignment.
- Preventing takeover through a public player ID, and stopping retries after removal, rejection, or destruction.

## Physical browser checks

Use a desktop host and at least two players. Repeat on iOS Safari, Android Chrome, and a desktop browser. Use HTTPS with working signaling. Pause the game timer when checking exact hand/state preservation; otherwise normal game progression can change cards and points while a player is away.

1. Submit cards, add a reaction during judging, and assign a distinctive score. Record the seat name, hand, submission, and score.
2. Background the player for 5 seconds, then for 30 seconds, then lock the phone for two minutes. Return each time. The same seat should resume, with no duplicate player. After about 20 seconds without messages, the host should show that seat disconnected while retaining it.
3. Switch between Wi-Fi and cellular, and try airplane mode for 30 seconds. On restoration, recovery should finish automatically once a new connection can be established.
4. Reload, close/reopen the tab, and rejoin the room in a new tab in the same browser profile. The saved token should restore the seat. A different browser/private context requires host reassignment.
5. Rejoin while the old tab is still open. The latest connection should control the original seat; the old connection should stop controlling it.
6. In Admin controls, reassign a connected newcomer (including a spectator) to the affected seat, even if it still says Connected. Verify the destination's name, cards, score, reactions, and judge role remain intact. Verify the old controller cannot reclaim that seat automatically.
7. Reload the replacement player's tab and confirm it returns to the reassigned seat, not its former seat.
8. Remove a player or reject a join at the spectator limit. Confirm the browser does not endlessly reconnect.
9. Repeat with image cards, confirming images remain available or can be retried after interrupted downloads.

Record browser/OS versions, whether the host was foregrounded, the network transition, and how long recovery took. Background suspension cannot be prevented by this peer-to-peer client; these changes detect stale channels and restore their seats. Host-tab loss/reload is a separate problem and is not recovered by this protocol.

## Multiple local test clients

Both `npm run dev` and `npm run dev:full` use `.env.local-peer`, which enables `VITE_DEV_CLIENTS=true`. The join form shows a **Dev client** checkbox, checked by default. Each dev join gets an independent in-memory recovery token, including joins from duplicated tabs, without replacing the normal room token in browser storage. Automatic connection retries retain that identity; a reload/new join starts a new test seat.

Uncheck **Dev client** to exercise normal persistent seat recovery across reloads or tabs. With the environment flag absent or false, the checkbox is hidden and only normal recovery is used.
