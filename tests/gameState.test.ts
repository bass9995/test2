import { describe, it, expect } from "vitest";
import { GameState } from "../src/game/gameState.js";
import { SevenBagRandomizer } from "../src/game/randomizer.js";
import { LOCK_DELAY_MAX_RESETS } from "../src/game/constants.js";
import type { TetrominoType } from "../src/game/tetromino.js";
import type { Tetromino } from "../src/game/tetromino.js";

/** A deterministic RNG that always returns 0 (produces sorted bags). */
function zeroRNG() {
  return { next: () => 0 };
}

describe("GameState construction", () => {
  it("snapshot().current is non-null and linesCleared === 0 after construction", () => {
    const gs = new GameState();
    const snap = gs.snapshot();
    expect(snap.current).not.toBeNull();
    expect(snap.totalLinesCleared).toBe(0);
  });
});

describe("AC-3: lock delay 500ms", () => {
  it("does not lock at 490ms but locks within 510ms after grounding", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    // Disable gravity so we control movement
    gs.setGravityInterval(999_999);

    // Drive the piece to the floor via softDrop
    for (let i = 0; i < 30; i++) {
      gs.softDrop();
    }

    // Piece should now be grounded; lock timer has started
    // Tick 490ms — should NOT lock
    const events490 = gs.tick(490);
    expect(events490.locked).toBe(false);

    // Tick another 20ms (cumulative 510ms) — should lock
    const events510 = gs.tick(20);
    expect(events510.locked).toBe(true);
  });
});

describe("Lock-delay reset on movement", () => {
  it("moveLeft while grounded resets the lock-delay timer; tick(490) right after does not lock", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);

    // Drive to the floor
    for (let i = 0; i < 30; i++) {
      gs.softDrop();
    }

    // Advance 490ms — should not lock yet
    gs.tick(490);

    // Move left (or right) — this resets the timer back to 500ms
    const moved = gs.moveLeft();
    // The piece might be at x=3 already; try right if left fails
    if (!moved) {
      gs.moveRight();
    }

    // Now tick 490ms again — should NOT lock (timer was reset)
    const events = gs.tick(490);
    expect(events.locked).toBe(false);
  });

  it("after LOCK_DELAY_MAX_RESETS resets, additional moveLeft does NOT reset; piece locks on next eligible tick", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);

    // Drive to the floor
    for (let i = 0; i < 30; i++) {
      gs.softDrop();
    }

    // Exhaust all resets by alternating left/right
    for (let i = 0; i < LOCK_DELAY_MAX_RESETS; i++) {
      // Alternate direction to keep piece in bounds
      if (i % 2 === 0) {
        if (!gs.moveLeft()) gs.moveRight();
      } else {
        if (!gs.moveRight()) gs.moveLeft();
      }
      // Small tick to simulate time between moves without locking
      gs.tick(1);
    }

    // Now the reset count should be exhausted.
    // Advance 490ms — should not lock yet (timer could be near expiry but not past)
    // Then do one more move (should NOT reset)
    gs.tick(490);
    if (!gs.moveLeft()) gs.moveRight(); // This move should NOT reset the timer

    // Tick 20ms more → total >500ms since last reset → should lock
    const events = gs.tick(20);
    expect(events.locked).toBe(true);
  });
});

describe("softDrop", () => {
  it("a successful softDrop() lowers the piece by 1 row (y increments)", () => {
    const gs = new GameState({ randomizer: new SevenBagRandomizer(zeroRNG()) });
    gs.setGravityInterval(999_999);

    const before = gs.snapshot().current!;
    const result = gs.softDrop();
    expect(result).toBe(true);
    const after = gs.snapshot().current!;
    expect(after.y).toBe(before.y + 1);
  });
});

describe("Game over", () => {
  it("gameOver is true when newly spawned piece collides immediately", () => {
    // Strategy:
    // - Spawn first O-piece at y=18, x=4.  O is 2x2 so cells are at rows 18-19
    //   (the floor), meaning it is immediately grounded (row 20 would be OOB).
    // - Force-lock it on the next tick (500ms won't expire but forceLock bypasses).
    // - Spawn second O-piece at y=18, x=4 — same position as locked piece → collision.
    let spawnCount = 0;
    const spawnSeq: Tetromino[] = [
      { type: "O", rotation: 0, x: 4, y: 18 }, // first: locks at the floor
      { type: "O", rotation: 0, x: 4, y: 18 }, // second: overlaps locked cells
    ];

    const customSpawn = (_type: TetrominoType): Tetromino => {
      const pos = spawnSeq[spawnCount] ?? spawnSeq[spawnSeq.length - 1]!;
      spawnCount += 1;
      return pos!;
    };

    const gs = new GameState({
      randomizer: new SevenBagRandomizer(zeroRNG()),
      spawn: customSpawn,
    });

    gs.setGravityInterval(999_999);

    // First piece is at y=18 — grounded because y+1=19 row exists but y=19 is
    // the last row (index 19) and y+1=20 is out of bounds.
    // forceLockOnNextTick bypasses the 500ms wait.
    gs.forceLockOnNextTick();
    const ev = gs.tick(1);

    // First O locked at (4,18)-(5,19). Second O spawned at (4,18) → collision.
    expect(ev.locked).toBe(true);
    expect(ev.gameOver).toBe(true);
  });
});
