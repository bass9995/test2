import type { TetrominoType } from "./tetromino.js";

export interface HoldSwap {
  /** What the caller should now use as the active piece's type. */
  toSpawn: TetrominoType;
  /** What is now held. */
  newHeld: TetrominoType;
}

export class HoldQueue {
  private held: TetrominoType | null = null;
  private usedThisTurn: boolean = false;

  /** Held type, or null if nothing is held yet. */
  getHeld(): TetrominoType | null {
    return this.held;
  }

  /** Has the player already used hold this turn? */
  isUsedThisTurn(): boolean {
    return this.usedThisTurn;
  }

  /**
   * Attempts to swap the current piece with the held piece.
   * Returns null if hold has already been used this turn.
   * If nothing was held, returns { toSpawn: nextFromQueue, newHeld: currentType }.
   * If something was held, returns { toSpawn: previouslyHeld, newHeld: currentType }.
   */
  swap(currentType: TetrominoType, nextFromQueue: TetrominoType): HoldSwap | null {
    if (this.usedThisTurn) return null;

    const toSpawn = this.held ?? nextFromQueue;
    const newHeld = currentType;

    this.held = newHeld;
    this.usedThisTurn = true;

    return { toSpawn, newHeld };
  }

  /** Called when a piece locks; allows hold to be used again. */
  onPieceLocked(): void {
    this.usedThisTurn = false;
  }

  /** Reset to a fresh state (for game restart). */
  reset(): void {
    this.held = null;
    this.usedThisTurn = false;
  }
}
