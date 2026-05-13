import type { Board } from "./rotation.js";
import { collides } from "./rotation.js";
import type { Tetromino } from "./tetromino.js";
import { cellsOf } from "./tetromino.js";
import { BOARD_WIDTH, BOARD_HEIGHT } from "./constants.js";

/** Mutable board variant used internally. */
export type MutableBoard = Array<Array<0 | 1>>;

export function createEmptyBoard(): MutableBoard {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array.from({ length: BOARD_WIDTH }, () => 0 as 0 | 1)
  );
}

export function cloneBoard(board: Board): MutableBoard {
  return board.map((row) => [...row] as Array<0 | 1>);
}

export function collide(piece: Tetromino, board: Board): boolean {
  return collides(piece, board);
}

/**
 * Returns a new board with the piece's cells set to 1.
 * Throws if any cell would be out of bounds (caller should have collision-checked).
 */
export function lockPiece(piece: Tetromino, board: Board): MutableBoard {
  const result = cloneBoard(board);
  for (const { x, y } of cellsOf(piece)) {
    if (y < 0 || y >= BOARD_HEIGHT || x < 0 || x >= BOARD_WIDTH) {
      throw new Error(`lockPiece: cell (${x}, ${y}) is out of bounds`);
    }
    result[y][x] = 1;
  }
  return result;
}

export interface ClearResult {
  board: MutableBoard;
  /** 0..4 number of cleared lines. */
  lines: 0 | 1 | 2 | 3 | 4;
  /** Indices of the cleared rows (top-to-bottom in original board), useful for animations. */
  rows: number[];
}

/**
 * Removes any fully-filled rows and returns a board where those rows have been
 * stripped (top of the board re-padded with empty rows).
 */
export function clearLines(board: Board): ClearResult {
  const clearedRows: number[] = [];
  const surviving: Array<Array<0 | 1>> = [];

  for (let y = 0; y < board.length; y++) {
    const row = board[y];
    if (row.every((cell) => cell === 1)) {
      clearedRows.push(y);
    } else {
      surviving.push([...row] as Array<0 | 1>);
    }
  }

  const count = clearedRows.length;
  // Pad the top with empty rows
  const emptyRows: Array<Array<0 | 1>> = Array.from({ length: count }, () =>
    Array.from({ length: BOARD_WIDTH }, () => 0 as 0 | 1)
  );

  return {
    board: [...emptyRows, ...surviving],
    lines: count as 0 | 1 | 2 | 3 | 4,
    rows: clearedRows,
  };
}
