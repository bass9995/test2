import type { Tetromino } from "./tetromino.js";
import type { Board } from "./rotation.js";
import { collides } from "./rotation.js";

/**
 * Returns the lowest valid Y for the given piece — i.e. the y of the ghost piece.
 * Starts at piece.y and increments y until colliding; returns the last non-colliding y.
 */
export function computeGhostY(piece: Tetromino, board: Board): number {
  let y = piece.y;
  while (true) {
    const next: Tetromino = { ...piece, y: y + 1 };
    if (collides(next, board)) {
      return y;
    }
    y += 1;
  }
}
