/**
 * 7-bag randomizer for the falling-block puzzle.
 *
 * A "bag" contains one copy of each of the 7 tetromino types.
 * Fisher-Yates shuffle is applied to each new bag.
 * A small lookahead queue is maintained so preview(n) can return upcoming
 * pieces without consuming them from the draw sequence.
 */

import type { TetrominoType } from "./tetromino.js";

const ALL_TYPES: ReadonlyArray<TetrominoType> = [
  "I", "O", "T", "S", "Z", "J", "L",
] as const;

export interface RNG {
  /** Returns a float in [0, 1). */
  next(): number;
}

/** Default RNG backed by Math.random(). */
const mathRNG: RNG = { next: () => Math.random() };

/** Fisher-Yates in-place shuffle using the supplied RNG. */
function shuffle<T>(arr: T[], rng: RNG): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j] as T;
    arr[j] = tmp as T;
  }
}

/** Creates one shuffled bag of all 7 types. */
function makeBag(rng: RNG): TetrominoType[] {
  const bag = [...ALL_TYPES] as TetrominoType[];
  shuffle(bag, rng);
  return bag;
}

export class SevenBagRandomizer {
  private readonly rng: RNG;
  /**
   * Lookahead queue: the front of this array is the next piece to be returned.
   * We always keep at least one full bag in the queue so preview(7) works
   * without needing to generate extra bags mid-preview.
   */
  private queue: TetrominoType[];

  constructor(rng: RNG = mathRNG) {
    this.rng = rng;
    // Start with two bags so preview(up to 14) works immediately.
    this.queue = [...makeBag(this.rng), ...makeBag(this.rng)];
  }

  /**
   * Returns the next tetromino type and removes it from the queue.
   * Automatically appends a new shuffled bag when the queue drops below 7.
   */
  next(): TetrominoType {
    // Ensure we always have at least 7 pieces queued after this draw.
    if (this.queue.length <= 7) {
      this.queue.push(...makeBag(this.rng));
    }
    return this.queue.shift() as TetrominoType;
  }

  /**
   * Returns the next `n` upcoming types without consuming them from the queue.
   * Grows the internal queue with additional bags as needed.
   */
  preview(n: number): TetrominoType[] {
    while (this.queue.length < n) {
      this.queue.push(...makeBag(this.rng));
    }
    return this.queue.slice(0, n);
  }
}
