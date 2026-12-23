import { it, expect, vi } from "vitest";
import { GameEngine } from "../../src/engines/GameEngine";
import type { RoomSettings, RoomState } from "../../src/engines/state";

type Puzzle = RoomState<
  RoomSettings & { moves: number },
  { remaining: number },
  "solving"
>;

class ClocklessPuzzle extends GameEngine<Puzzle> {
  start() {
    this.state.game = { remaining: this.state.settings.moves };
    this.state.phase = "solving";
  }
  advancePhase() {
    this.state.phase = "finished";
  }
  viewFor() {
    return structuredClone(this.state);
  }
}

it("runs a game without a clock, decks or party-specific settings", () => {
  const broadcast = vi.fn();
  const engine = new ClocklessPuzzle(
    {
      roomCode: "TEST",
      players: [],
      serverTime: 0,
      phase: "lobby",
      settings: {
        schemaVersion: 1,
        id: "test",
        name: "test",
        moves: 5,
        maxPlayers: 1,
        maxSpectators: 0,
        allowSpectators: false,
        lateJoin: false,
        takeoverDisconnectedPlayers: false,
        fullRoomFallback: "reject",
      },
    },
    broadcast,
  );
  engine.start();
  engine.pauseTimer();
  engine.addTime();
  engine.resumeTimer();
  engine.tick();
  expect(broadcast).not.toHaveBeenCalled();
  expect(engine.viewFor()).toMatchObject({
    phase: "solving",
    game: { remaining: 5 },
  });
  engine.advancePhase();
  engine.playAgain();
  expect(engine.viewFor().phase).toBe("lobby");
  expect(engine.viewFor().game).toBeUndefined();
});
