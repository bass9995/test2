import { describe, it, expect } from "vitest";
import { computeGhostY } from "../src/game/ghost.js";
import { collides } from "../src/game/rotation.js";
import { createEmptyBoard } from "../src/game/playfield.js";
import { BOARD_WIDTH, BOARD_HEIGHT } from "../src/game/constants.js";
import type { Tetromino } from "../src/game/tetromino.js";
import type { Board } from "../src/game/rotation.js";

/** Brute-force ghost Y: increment y from piece.y until collision, return last valid y. */
function bruteForceGhostY(piece: Tetromino, board: Board): number {
  let y = piece.y;
  while (true) {
    const next: Tetromino = { ...piece, y: y + 1 };
    if (collides(next, board)) return y;
    y += 1;
  }
}

describe("computeGhostY", () => {
  it("empty board: O-piece at y=0 drops to bottom", () => {
    const board = createEmptyBoard();
    const piece: Tetromino = { type: "O", rotation: 0, x: 3, y: 0 };
    const expected = bruteForceGhostY(piece, board);
    expect(computeGhostY(piece, board)).toBe(expected);
    // O is 2x2, so ghost y = BOARD_HEIGHT - 2 = 18
    expect(expected).toBe(BOARD_HEIGHT - 2);
  });

  it("empty board: I-piece at y=0, rotation 0 (bar in row 1 of 4x4)", () => {
    const board = createEmptyBoard();
    const piece: Tetromino = { type: "I", rotation: 0, x: 3, y: 0 };
    const expected = bruteForceGhostY(piece, board);
    expect(computeGhostY(piece, board)).toBe(expected);
  });

  it("empty board: T-piece at y=0", () => {
    const board = createEmptyBoard();
    const piece: Tetromino = { type: "T", rotation: 0, x: 3, y: 0 };
    const expected = bruteForceGhostY(piece, board);
    expect(computeGhostY(piece, board)).toBe(expected);
  });

  it("board with bottom row filled: O-piece stops two rows above floor", () => {
    const board = createEmptyBoard();
    // Fill bottom row (y=19)
    for (let x = 0; x < BOARD_WIDTH; x++) {
      board[19][x] = 1;
    }
    const piece: Tetromino = { type: "O", rotation: 0, x: 3, y: 0 };
    const expected = bruteForceGhostY(piece, board);
    expect(computeGhostY(piece, board)).toBe(expected);
    // O occupies 2 rows; bottom-most at ghost_y+1, blocked at y=19 → ghost_y=17
    expect(expected).toBe(BOARD_HEIGHT - 3);
  });

  it("board with stack on the left: O-piece at x=0 stops on top of stack", () => {
    const board = createEmptyBoard();
    // Fill left 2 columns from y=10 to y=19
    for (let y = 10; y < BOARD_HEIGHT; y++) {
      board[y][0] = 1;
      board[y][1] = 1;
    }
    const piece: Tetromino = { type: "O", rotation: 0, x: 0, y: 0 };
    const expected = bruteForceGhostY(piece, board);
    expect(computeGhostY(piece, board)).toBe(expected);
    // O 2x2 at x=0: cells at (0,y),(1,y),(0,y+1),(1,y+1); stack starts at y=10
    // ghost lands at y=8 (y+1=9 is clear, y+2=10 is blocked)
    expect(expected).toBe(8);
  });

  it("board with midway column stack: T-piece stops on top of stack", () => {
    const board = createEmptyBoard();
    // Stack some cells at y=12 in column 4
    for (let y = 12; y < BOARD_HEIGHT; y++) {
      board[y][4] = 1;
    }
    // T-piece rotation 0: [[0,1,0],[1,1,1],[0,0,0]] at x=3
    // cells: (4,y),(3,y+1),(4,y+1),(5,y+1)
    // column 4 is blocked at y=12 → cell (4,y) hits y=12 first
    const piece: Tetromino = { type: "T", rotation: 0, x: 3, y: 0 };
    const expected = bruteForceGhostY(piece, board);
    expect(computeGhostY(piece, board)).toBe(expected);
  });
});
