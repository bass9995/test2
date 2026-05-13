import type { Board, RotationDirection } from "./rotation.js";
import { collides as collideFn, tryRotate } from "./rotation.js";
import type { Tetromino, TetrominoType } from "./tetromino.js";
import { spawnPiece } from "./tetromino.js";
import { SevenBagRandomizer } from "./randomizer.js";
import {
  createEmptyBoard,
  lockPiece,
  clearLines,
  type MutableBoard,
} from "./playfield.js";
import { LOCK_DELAY_MS, LOCK_DELAY_MAX_RESETS } from "./constants.js";
import { HoldQueue } from "./hold.js";
import { computeGhostY } from "./ghost.js";

export interface GameStateSnapshot {
  readonly board: Board;
  readonly current: Tetromino | null;
  readonly nextQueue: ReadonlyArray<TetrominoType>;
  readonly isLocking: boolean;
  readonly ghostY: number | null;
  readonly held: TetrominoType | null;
  readonly level: number;
  readonly totalLinesCleared: number;
  readonly isGameOver: boolean;
  readonly isPaused: boolean;
}

export interface GameStateOptions {
  randomizer?: SevenBagRandomizer;
  /** For deterministic tests. */
  spawn?: (type: TetrominoType) => Tetromino;
}

export interface TickEvents {
  locked: boolean;
  linesCleared: 0 | 1 | 2 | 3 | 4;
  /** True if a newly spawned piece collided immediately. */
  gameOver: boolean;
}

/** Gravity formula: gravityIntervalMs = Math.max(50, 1000 * 0.85^(level-1)) */
function computeGravityInterval(level: number): number {
  return Math.max(50, 1000 * Math.pow(0.85, level - 1));
}

export class GameState {
  private board: MutableBoard;
  private current: Tetromino | null;
  private randomizer: SevenBagRandomizer;
  private spawnFn: (type: TetrominoType) => Tetromino;
  private nextQueue: TetrominoType[];
  private totalLinesCleared: number;

  // Gravity
  private gravityAccumMs: number;
  private gravityIntervalMs: number;
  /** When true, gravityIntervalMs was set manually via setGravityInterval and overrides the formula. */
  private gravityOverride: boolean;

  // Lock delay
  private isLocking: boolean;
  private lockDelayRemainingMs: number;
  private lockResetCount: number;
  private forceLock: boolean;

  // Hold
  private holdQueue: HoldQueue;

  // Level
  private level: number;

  // Game over / pause
  private isGameOver: boolean;
  private isPaused: boolean;

  constructor(opts?: GameStateOptions) {
    this.randomizer = opts?.randomizer ?? new SevenBagRandomizer();
    this.spawnFn = opts?.spawn ?? spawnPiece;
    this.board = createEmptyBoard();
    this.totalLinesCleared = 0;
    this.gravityAccumMs = 0;
    this.level = 1;
    this.gravityIntervalMs = computeGravityInterval(1);
    this.gravityOverride = false;
    this.isLocking = false;
    this.lockDelayRemainingMs = LOCK_DELAY_MS;
    this.lockResetCount = 0;
    this.forceLock = false;
    this.holdQueue = new HoldQueue();
    this.isGameOver = false;
    this.isPaused = false;

    const firstType = this.randomizer.next();
    this.nextQueue = this.randomizer.preview(5);
    this.current = this.spawnFn(firstType);
  }

  snapshot(): GameStateSnapshot {
    return {
      board: this.board.map((row) => [...row] as ReadonlyArray<0 | 1>),
      current: this.current,
      nextQueue: [...this.nextQueue],
      isLocking: this.isLocking,
      ghostY: this.current !== null ? computeGhostY(this.current, this.board) : null,
      held: this.holdQueue.getHeld(),
      level: this.level,
      totalLinesCleared: this.totalLinesCleared,
      isGameOver: this.isGameOver,
      isPaused: this.isPaused,
    };
  }

  tick(deltaMs: number): TickEvents {
    const events: TickEvents = { locked: false, linesCleared: 0, gameOver: false };

    // No-ops
    if (this.isPaused) return events;
    if (this.isGameOver) return events;

    if (this.current === null) {
      return events;
    }

    // --- Gravity ---
    this.gravityAccumMs += deltaMs;
    while (this.gravityAccumMs >= this.gravityIntervalMs) {
      const dropped = this.tryDrop();
      if (!dropped) break;
      this.gravityAccumMs -= this.gravityIntervalMs;
    }
    if (this.current === null) return events;

    // --- Lock delay ---
    const grounded = this.isGrounded(this.current);

    if (grounded) {
      if (!this.isLocking) {
        this.isLocking = true;
        this.lockDelayRemainingMs = LOCK_DELAY_MS;
      }

      if (this.forceLock) {
        this.lockDelayRemainingMs = 0;
        this.forceLock = false;
      } else {
        this.lockDelayRemainingMs -= deltaMs;
      }

      if (this.lockDelayRemainingMs <= 0) {
        this.performLock(events);
      }
    } else {
      this.isLocking = false;
    }

    return events;
  }

  /** Internal: lock current piece, clear lines, update level, spawn next. */
  private performLock(events: TickEvents): void {
    if (this.current === null) return;

    this.board = lockPiece(this.current, this.board);
    const clearResult = clearLines(this.board);
    this.board = clearResult.board;

    const prevLevel = this.level;
    this.totalLinesCleared += clearResult.lines;
    this.level = Math.floor(this.totalLinesCleared / 10) + 1;

    // Update gravity when level changes (only if not manually overridden, or level-up after override)
    if (!this.gravityOverride || this.level > prevLevel) {
      this.gravityIntervalMs = computeGravityInterval(this.level);
      this.gravityOverride = false;
    }

    events.locked = true;
    events.linesCleared = clearResult.lines;

    this.holdQueue.onPieceLocked();

    this.gravityAccumMs = 0;
    this.isLocking = false;
    this.lockDelayRemainingMs = LOCK_DELAY_MS;
    this.lockResetCount = 0;

    const nextType = this.randomizer.next();
    this.nextQueue = this.randomizer.preview(5);
    const spawned = this.spawnFn(nextType);

    if (collideFn(spawned, this.board)) {
      this.current = null;
      this.isGameOver = true;
      events.gameOver = true;
    } else {
      this.current = spawned;
    }
  }

  private isGrounded(piece: Tetromino): boolean {
    const below: Tetromino = { ...piece, y: piece.y + 1 };
    return collideFn(below, this.board);
  }

  private tryDrop(): boolean {
    if (this.current === null) return false;
    const moved: Tetromino = { ...this.current, y: this.current.y + 1 };
    if (collideFn(moved, this.board)) {
      return false;
    }
    this.current = moved;
    return true;
  }

  moveLeft(): boolean {
    if (this.current === null) return false;
    if (this.isPaused) return false;
    if (this.isGameOver) return false;
    const moved: Tetromino = { ...this.current, x: this.current.x - 1 };
    if (collideFn(moved, this.board)) return false;
    this.current = moved;
    this.resetLockDelayIfGrounded();
    return true;
  }

  moveRight(): boolean {
    if (this.current === null) return false;
    if (this.isPaused) return false;
    if (this.isGameOver) return false;
    const moved: Tetromino = { ...this.current, x: this.current.x + 1 };
    if (collideFn(moved, this.board)) return false;
    this.current = moved;
    this.resetLockDelayIfGrounded();
    return true;
  }

  rotate(direction: RotationDirection): boolean {
    if (this.current === null) return false;
    if (this.isPaused) return false;
    if (this.isGameOver) return false;
    const rotated = tryRotate(this.current, direction, this.board);
    if (rotated === null) return false;
    this.current = rotated;
    this.resetLockDelayIfGrounded();
    return true;
  }

  softDrop(): boolean {
    if (this.current === null) return false;
    if (this.isPaused) return false;
    if (this.isGameOver) return false;
    const moved: Tetromino = { ...this.current, y: this.current.y + 1 };
    if (collideFn(moved, this.board)) return false;
    this.current = moved;
    // Start lock-delay if now grounded, but do NOT reset it
    if (this.isGrounded(this.current) && !this.isLocking) {
      this.isLocking = true;
      this.lockDelayRemainingMs = LOCK_DELAY_MS;
    }
    return true;
  }

  /**
   * Swap the current piece with the held piece, if hold hasn't been used this turn.
   * Returns true on success.
   */
  hold(): boolean {
    if (this.current === null) return false;
    if (this.isPaused) return false;
    if (this.isGameOver) return false;

    const currentType = this.current.type;
    const nextFromQueue = this.nextQueue[0]!;

    const result = this.holdQueue.swap(currentType, nextFromQueue);
    if (result === null) return false;

    // If hold consumed from the queue (nothing was held), advance the randomizer
    if (this.holdQueue.getHeld() === currentType && result.toSpawn === nextFromQueue) {
      // consumed nextFromQueue — need to actually draw from randomizer
      this.randomizer.next();
      this.nextQueue = this.randomizer.preview(5);
    }

    // Spawn the piece to use
    this.current = this.spawnFn(result.toSpawn);

    // Reset lock delay state
    this.isLocking = false;
    this.lockDelayRemainingMs = LOCK_DELAY_MS;
    this.lockResetCount = 0;
    this.gravityAccumMs = 0;

    // If new piece is grounded, apply one lock delay reset (counted)
    if (this.current !== null && this.isGrounded(this.current)) {
      this.resetLockDelayIfGrounded();
    }

    return true;
  }

  /**
   * Drop the current piece to the lowest valid y, lock immediately.
   * Bypasses lock-delay entirely. Returns events.
   */
  hardDrop(): TickEvents {
    const events: TickEvents = { locked: false, linesCleared: 0, gameOver: false };
    if (this.current === null) return events;
    if (this.isPaused) return events;
    if (this.isGameOver) return events;

    // Move piece to ghost position
    const ghostY = computeGhostY(this.current, this.board);
    this.current = { ...this.current, y: ghostY };

    // Lock immediately
    this.performLock(events);

    return events;
  }

  forceLockOnNextTick(): void {
    this.forceLock = true;
  }

  setGravityInterval(ms: number): void {
    this.gravityIntervalMs = ms;
    this.gravityOverride = true;
  }

  /** Level >= 1, advances every 10 lines cleared. */
  getLevel(): number {
    return this.level;
  }

  /** Total lines cleared this game. */
  getTotalLinesCleared(): number {
    return this.totalLinesCleared;
  }

  /** Returns true after a game-over has been triggered. */
  getIsGameOver(): boolean {
    return this.isGameOver;
  }

  /** Pause the game. While paused, tick/move/drop/hold are no-ops. */
  pause(): void {
    this.isPaused = true;
  }

  /** Resume the game after a pause. */
  resume(): void {
    this.isPaused = false;
  }

  /** Returns true if the game is currently paused. */
  getIsPaused(): boolean {
    return this.isPaused;
  }

  /**
   * Reset state to a fresh start.
   * Reuses the randomizer instance from the constructor if one was provided.
   */
  reset(): void {
    // Re-create randomizer to get fresh sequence (SevenBagRandomizer doesn't have a reset method)
    this.randomizer = new SevenBagRandomizer();
    this.board = createEmptyBoard();
    this.totalLinesCleared = 0;
    this.level = 1;
    this.gravityAccumMs = 0;
    this.gravityIntervalMs = computeGravityInterval(1);
    this.gravityOverride = false;
    this.isLocking = false;
    this.lockDelayRemainingMs = LOCK_DELAY_MS;
    this.lockResetCount = 0;
    this.forceLock = false;
    this.holdQueue.reset();
    this.isGameOver = false;
    this.isPaused = false;

    const firstType = this.randomizer.next();
    this.nextQueue = this.randomizer.preview(5);
    this.current = this.spawnFn(firstType);
  }

  /**
   * @internal Test-only helper to simulate line clears for level progression testing.
   * Accepts any positive integer so tests can fast-forward multiple level boundaries
   * (e.g. n=10 to land exactly on the level-2 transition). Do not use in production code.
   */
  __testApplyLines(n: number): void {
    const prevLevel = this.level;
    this.totalLinesCleared += n;
    this.level = Math.floor(this.totalLinesCleared / 10) + 1;

    if (!this.gravityOverride || this.level > prevLevel) {
      this.gravityIntervalMs = computeGravityInterval(this.level);
      this.gravityOverride = false;
    }
  }

  /**
   * @internal Test-only getter to read the current gravity interval.
   */
  getGravityIntervalForTest(): number {
    return this.gravityIntervalMs;
  }

  private resetLockDelayIfGrounded(): void {
    if (this.current === null) return;
    if (!this.isGrounded(this.current)) return;
    if (this.lockResetCount >= LOCK_DELAY_MAX_RESETS) return;
    this.isLocking = true;
    this.lockDelayRemainingMs = LOCK_DELAY_MS;
    this.lockResetCount += 1;
  }
}
