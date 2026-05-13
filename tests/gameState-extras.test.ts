import { describe, it, expect } from "vitest";
import { GameState } from "../src/game/gameState.js";
import { SevenBagRandomizer } from "../src/game/randomizer.js";
import { BOARD_HEIGHT } from "../src/game/constants.js";
import type { TetrominoType } from "../src/game/tetromino.js";
import type { Tetromino } from "../src/game/tetromino.js";

/** Deterministic RNG that always returns 0 (sorted bags). */
function zeroRNG() {
  return { next: () => 0 };
}

// ---------------------------------------------------------------------------
// Hold
// ---------------------------------------------------------------------------

describe("hold()", () => {
  it("hold() on a fresh state returns true; snapshot.held is set to first piece type", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);

    const before = gs.snapshot();
    const firstType = before.current!.type;

    const result = gs.hold();
    expect(result).toBe(true);

    const snap = gs.snapshot();
    expect(snap.held).toBe(firstType);
    // Current should now be a new piece (the one from the queue)
    expect(snap.current).not.toBeNull();
  });

  it("calling hold() twice in the same turn returns false on second call", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);

    expect(gs.hold()).toBe(true);
    expect(gs.hold()).toBe(false);
  });

  it("after tick causes a lock, hold becomes available again", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);

    // Use hold once this turn
    const held1 = gs.hold();
    expect(held1).toBe(true);
    expect(gs.snapshot().held).not.toBeNull();

    // Trying hold again immediately returns false
    expect(gs.hold()).toBe(false);

    // Drive to floor and force-lock
    for (let i = 0; i < 30; i++) gs.softDrop();
    gs.forceLockOnNextTick();
    const ev = gs.tick(1);
    expect(ev.locked).toBe(true);

    // Hold should be available again after lock
    const result = gs.hold();
    expect(result).toBe(true);
  });

  it("snapshot.held starts null", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    expect(gs.snapshot().held).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Ghost
// ---------------------------------------------------------------------------

describe("snapshot ghostY", () => {
  it("ghostY is non-null when there is a current piece", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    const snap = gs.snapshot();
    expect(snap.current).not.toBeNull();
    expect(snap.ghostY).not.toBeNull();
  });

  it("ghostY >= current.y", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    const snap = gs.snapshot();
    expect(snap.ghostY!).toBeGreaterThanOrEqual(snap.current!.y);
  });
});

// ---------------------------------------------------------------------------
// Hard drop
// ---------------------------------------------------------------------------

describe("hardDrop()", () => {
  it("hardDrop() immediately locks the piece (locked === true)", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);

    const ev = gs.hardDrop();
    expect(ev.locked).toBe(true);
  });

  it("after hardDrop, board contains the locked piece's cells", () => {
    const customSpawn = (_type: TetrominoType): Tetromino => ({
      type: "O",
      rotation: 0,
      x: 4,
      y: 0,
    });

    const gs = new GameState({
      randomizer: new SevenBagRandomizer(zeroRNG()),
      spawn: customSpawn,
    });
    gs.setGravityInterval(999_999);

    // Before drop: current is O at (4, 0)
    const snap0 = gs.snapshot();
    expect(snap0.current!.type).toBe("O");

    gs.hardDrop();

    const snap1 = gs.snapshot();
    // O-piece dropped to the bottom: cells at rows 18-19, cols 4-5
    const board = snap1.board;
    expect(board[BOARD_HEIGHT - 2][4]).toBe(1);
    expect(board[BOARD_HEIGHT - 2][5]).toBe(1);
    expect(board[BOARD_HEIGHT - 1][4]).toBe(1);
    expect(board[BOARD_HEIGHT - 1][5]).toBe(1);

    // Current piece is now the next piece (a new spawn)
    expect(snap1.current).not.toBeNull();
  });

  it("hardDrop while paused returns no lock event", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);
    gs.pause();

    const ev = gs.hardDrop();
    expect(ev.locked).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Level tracking
// ---------------------------------------------------------------------------

describe("level tracking", () => {
  it("getLevel() starts at 1", () => {
    const gs = new GameState();
    expect(gs.getLevel()).toBe(1);
    expect(gs.snapshot().level).toBe(1);
  });

  it("getTotalLinesCleared() starts at 0", () => {
    const gs = new GameState();
    expect(gs.getTotalLinesCleared()).toBe(0);
    expect(gs.snapshot().totalLinesCleared).toBe(0);
  });

  it("after __testApplyLines(10), level becomes 2", () => {
    const gs = new GameState();
    gs.__testApplyLines(10);
    expect(gs.getLevel()).toBe(2);
    expect(gs.getTotalLinesCleared()).toBe(10);
  });

  it("after __testApplyLines(9) + __testApplyLines(1), level becomes 2", () => {
    const gs = new GameState();
    gs.__testApplyLines(4);
    gs.__testApplyLines(4);
    gs.__testApplyLines(1);
    expect(gs.getLevel()).toBe(1);
    gs.__testApplyLines(1);
    expect(gs.getLevel()).toBe(2);
  });

  it("level advances correctly at 10, 20, 30 lines", () => {
    const gs = new GameState();
    gs.__testApplyLines(10);
    expect(gs.getLevel()).toBe(2);
    gs.__testApplyLines(10);
    expect(gs.getLevel()).toBe(3);
    gs.__testApplyLines(10);
    expect(gs.getLevel()).toBe(4);
  });
});

// ---------------------------------------------------------------------------
// Gravity formula
// ---------------------------------------------------------------------------

describe("gravity formula", () => {
  it("at level 1, gravityIntervalMs is 1000ms", () => {
    const gs = new GameState();
    // Level 1: Math.max(50, 1000 * 0.85^0) = 1000
    expect(gs.getGravityIntervalForTest()).toBeCloseTo(1000, 0);
  });

  it("at level 2 (via __testApplyLines), gravityIntervalMs is ~850ms", () => {
    const gs = new GameState();
    gs.__testApplyLines(10);
    // Level 2: Math.max(50, 1000 * 0.85^1) = 850
    expect(gs.getGravityIntervalForTest()).toBeCloseTo(850, 0);
  });

  it("setGravityInterval overrides formula until next level-up", () => {
    const gs = new GameState();
    gs.setGravityInterval(999_999);
    expect(gs.getGravityIntervalForTest()).toBe(999_999);

    // Level up — override should clear
    gs.__testApplyLines(10);
    expect(gs.getLevel()).toBe(2);
    // After level-up, formula takes over: ~850
    expect(gs.getGravityIntervalForTest()).toBeCloseTo(850, 0);
  });
});

// ---------------------------------------------------------------------------
// Game over
// ---------------------------------------------------------------------------

describe("getIsGameOver()", () => {
  it("is false at start", () => {
    const gs = new GameState();
    expect(gs.getIsGameOver()).toBe(false);
    expect(gs.snapshot().isGameOver).toBe(false);
  });

  it("tick is a no-op after game over", () => {
    let spawnCount = 0;
    const customSpawn = (_type: TetrominoType): Tetromino => {
      spawnCount += 1;
      return { type: "O", rotation: 0, x: 4, y: 18 };
    };

    const gs = new GameState({
      randomizer: new SevenBagRandomizer(zeroRNG()),
      spawn: customSpawn,
    });
    gs.setGravityInterval(999_999);

    // Lock first piece at y=18 (near floor) — second spawn collides → game over
    gs.forceLockOnNextTick();
    const ev1 = gs.tick(1);
    expect(ev1.gameOver).toBe(true);
    expect(gs.getIsGameOver()).toBe(true);

    // Subsequent tick should be no-op
    const ev2 = gs.tick(1000);
    expect(ev2.locked).toBe(false);
    expect(ev2.gameOver).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Pause
// ---------------------------------------------------------------------------

describe("pause / resume", () => {
  it("pause() makes getIsPaused() true", () => {
    const gs = new GameState();
    gs.pause();
    expect(gs.getIsPaused()).toBe(true);
    expect(gs.snapshot().isPaused).toBe(true);
  });

  it("tick while paused returns no-lock events", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(1); // ultra-fast gravity
    gs.pause();

    const ev = gs.tick(10_000);
    expect(ev.locked).toBe(false);
    expect(ev.linesCleared).toBe(0);
    expect(ev.gameOver).toBe(false);
  });

  it("moveLeft / moveRight / rotate / softDrop are no-ops while paused", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);
    const snapBefore = gs.snapshot();

    gs.pause();
    expect(gs.moveLeft()).toBe(false);
    expect(gs.moveRight()).toBe(false);
    expect(gs.rotate("CW")).toBe(false);
    expect(gs.softDrop()).toBe(false);

    const snapAfter = gs.snapshot();
    expect(snapAfter.current).toEqual(snapBefore.current);
  });

  it("resume() flips isPaused back to false; subsequent tick advances", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);

    gs.pause();
    expect(gs.getIsPaused()).toBe(true);
    gs.resume();
    expect(gs.getIsPaused()).toBe(false);

    // Drive piece to floor and verify tick can lock
    for (let i = 0; i < 30; i++) gs.softDrop();
    const ev = gs.tick(600);
    expect(ev.locked).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Reset
// ---------------------------------------------------------------------------

describe("reset()", () => {
  it("reset() returns level to 1, board to empty, gameOver/paused to false", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);

    // Accumulate some state
    gs.__testApplyLines(10);
    gs.pause();

    gs.reset();

    const snap = gs.snapshot();
    expect(snap.level).toBe(1);
    expect(snap.totalLinesCleared).toBe(0);
    expect(snap.isGameOver).toBe(false);
    expect(snap.isPaused).toBe(false);
    expect(snap.held).toBeNull();
    expect(snap.current).not.toBeNull();

    // Board should be all zeros
    for (const row of snap.board) {
      expect(row.every((c) => c === 0)).toBe(true);
    }
  });

  it("reset() after game over allows play to continue", () => {
    let spawnCount = 0;
    const customSpawn = (_type: TetrominoType): Tetromino => {
      spawnCount += 1;
      return { type: "O", rotation: 0, x: 4, y: 18 };
    };

    const gs = new GameState({
      randomizer: new SevenBagRandomizer(zeroRNG()),
      spawn: customSpawn,
    });
    gs.setGravityInterval(999_999);

    gs.forceLockOnNextTick();
    const ev = gs.tick(1);
    expect(ev.gameOver).toBe(true);

    gs.reset();
    expect(gs.getIsGameOver()).toBe(false);

    // Should be able to play again
    const ev2 = gs.tick(1);
    expect(ev2.gameOver).toBe(false);
  });
});
