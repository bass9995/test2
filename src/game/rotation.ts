/**
 * SRS rotation system with wall-kick tables.
 *
 * Coordinate system: (0,0) is top-left of the playfield. +x is right, +y is DOWN.
 *
 * The Tetris Wiki SRS tables use (+x right, +y UP).  To convert to our board
 * coordinate system we negate the y component: apply offset as (dx, -dy_wiki).
 * The kick tables below store offsets in Wiki convention [dx, dy_wiki], and
 * the negation happens at the point of application inside tryRotate.
 */

import type { Tetromino, Rotation } from "./tetromino.js";
import { cellsOf } from "./tetromino.js";

// 0 if cell is empty, 1 if filled. The board is row-major: board[y][x].
export type Board = ReadonlyArray<ReadonlyArray<0 | 1>>;

export type RotationDirection = "CW" | "CCW";

// ---------------------------------------------------------------------------
// SRS wall-kick tables (Wiki convention: +y UP)
// Key format: `${fromRotation}->${toRotation}`
// Each value is an array of 5 [dx, dy_wiki] offsets tried in order.
// ---------------------------------------------------------------------------

type Offset = readonly [number, number]; // [dx, dy_wiki]
type KickTable = Readonly<Record<string, ReadonlyArray<Offset>>>;

// JLSTZ kick table (3x3 pieces: J, L, S, T, Z)
const KICKS_JLSTZ: KickTable = {
  "0->1": [ [0,0], [-1,0], [-1, 1], [0,-2], [-1,-2] ],
  "1->0": [ [0,0], [ 1,0], [ 1,-1], [0, 2], [ 1, 2] ],
  "1->2": [ [0,0], [ 1,0], [ 1,-1], [0, 2], [ 1, 2] ],
  "2->1": [ [0,0], [-1,0], [-1, 1], [0,-2], [-1,-2] ],
  "2->3": [ [0,0], [ 1,0], [ 1, 1], [0,-2], [ 1,-2] ],
  "3->2": [ [0,0], [-1,0], [-1,-1], [0, 2], [-1, 2] ],
  "3->0": [ [0,0], [-1,0], [-1,-1], [0, 2], [-1, 2] ],
  "0->3": [ [0,0], [ 1,0], [ 1, 1], [0,-2], [ 1,-2] ],
} as const;

// I-piece kick table (4x4 matrix)
const KICKS_I: KickTable = {
  "0->1": [ [0,0], [-2,0], [ 1,0], [-2,-1], [ 1, 2] ],
  "1->0": [ [0,0], [ 2,0], [-1,0], [ 2, 1], [-1,-2] ],
  "1->2": [ [0,0], [-1,0], [ 2,0], [-1, 2], [ 2,-1] ],
  "2->1": [ [0,0], [ 1,0], [-2,0], [ 1,-2], [-2, 1] ],
  "2->3": [ [0,0], [ 2,0], [-1,0], [ 2, 1], [-1,-2] ],
  "3->2": [ [0,0], [-2,0], [ 1,0], [-2,-1], [ 1, 2] ],
  "3->0": [ [0,0], [ 1,0], [-2,0], [ 1,-2], [-2, 1] ],
  "0->3": [ [0,0], [-1,0], [ 2,0], [-1, 2], [ 2,-1] ],
} as const;

// ---------------------------------------------------------------------------
// Public helpers
// ---------------------------------------------------------------------------

/**
 * Returns true if placing `piece` on `board` causes any filled cell to be
 * out-of-bounds or overlap a filled board cell.
 */
export function collides(piece: Tetromino, board: Board): boolean {
  const boardHeight = board.length;
  const boardWidth = board[0]?.length ?? 0;
  const cells = cellsOf(piece);
  for (const { x, y } of cells) {
    if (x < 0 || x >= boardWidth) return true;
    if (y < 0 || y >= boardHeight) return true;
    if (board[y][x] === 1) return true;
  }
  return false;
}

/**
 * Attempts to rotate `piece` in `direction` using SRS wall kicks.
 *
 * Returns a new Tetromino in the rotated state if any kick offset succeeds,
 * or null if every offset results in a collision.
 *
 * The O-piece is symmetric; it is returned immediately with the updated
 * rotation field (no kick lookup needed).
 */
export function tryRotate(
  piece: Tetromino,
  direction: RotationDirection,
  board: Board
): Tetromino | null {
  // Compute target rotation: CW = +1, CCW = +3 (≡ -1) mod 4
  const targetRotation = ((piece.rotation + (direction === "CW" ? 1 : 3)) % 4) as Rotation;

  // O-piece is visually symmetric — no kick needed, just update rotation.
  if (piece.type === "O") {
    return { ...piece, rotation: targetRotation };
  }

  // Select the appropriate kick table
  const kickTable: KickTable =
    piece.type === "I" ? KICKS_I : KICKS_JLSTZ;

  const key = `${piece.rotation}->${targetRotation}`;
  const offsets = kickTable[key];

  // offsets should always exist for valid (from, to) pairs, but guard anyway
  if (offsets === undefined) return null;

  for (const [dx, dy_wiki] of offsets) {
    // Convert Wiki (+y up) to board coords (+y down): negate dy
    const candidate: Tetromino = {
      ...piece,
      rotation: targetRotation,
      x: piece.x + dx,
      y: piece.y - dy_wiki,
    };
    if (!collides(candidate, board)) {
      return candidate;
    }
  }

  return null;
}
