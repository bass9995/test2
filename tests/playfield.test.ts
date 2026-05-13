import { describe, it, expect } from "vitest";
import {
  createEmptyBoard,
  collide,
  lockPiece,
  clearLines,
} from "../src/game/playfield.js";
import { BOARD_WIDTH, BOARD_HEIGHT } from "../src/game/constants.js";
import type { Tetromino } from "../src/game/tetromino.js";

function makePiece(overrides: Partial<Tetromino> = {}): Tetromino {
  return {
    type: "O",
    rotation: 0,
    x: 4,
    y: 4,
    ...overrides,
  };
}

describe("createEmptyBoard", () => {
  it("returns a 20x10 array of zeros", () => {
    const board = createEmptyBoard();
    expect(board).toHaveLength(BOARD_HEIGHT); // 20 rows
    for (const row of board) {
      expect(row).toHaveLength(BOARD_WIDTH); // 10 cols
      expect(row.every((c) => c === 0)).toBe(true);
    }
  });
});

describe("collide", () => {
  it("returns true when piece extends below floor (y past BOARD_HEIGHT)", () => {
    const board = createEmptyBoard();
    // O-piece 2x2 at y=19 → cells at y=19 and y=20 (out of bounds)
    const piece = makePiece({ type: "O", x: 0, y: 19 });
    expect(collide(piece, board)).toBe(true);
  });

  it("returns true when piece extends past left wall", () => {
    const board = createEmptyBoard();
    // O-piece at x=-1 → cells at x=-1 and x=0
    const piece = makePiece({ type: "O", x: -1, y: 0 });
    expect(collide(piece, board)).toBe(true);
  });

  it("returns true when piece extends past right wall", () => {
    const board = createEmptyBoard();
    // O-piece 2x2 at x=9 → cells at x=9 and x=10 (out of bounds)
    const piece = makePiece({ type: "O", x: 9, y: 0 });
    expect(collide(piece, board)).toBe(true);
  });

  it("returns true when piece overlaps a filled cell on the board", () => {
    const board = createEmptyBoard();
    board[5][4] = 1;
    // O-piece at x=4, y=5 occupies (4,5),(5,5),(4,6),(5,6)
    const piece = makePiece({ type: "O", x: 4, y: 5 });
    expect(collide(piece, board)).toBe(true);
  });

  it("returns false for a piece in open space", () => {
    const board = createEmptyBoard();
    const piece = makePiece({ type: "O", x: 4, y: 4 });
    expect(collide(piece, board)).toBe(false);
  });
});

describe("lockPiece", () => {
  it("sets the cells of the piece to 1 and leaves other cells unchanged", () => {
    const board = createEmptyBoard();
    // O-piece at (4,4) fills (4,4),(5,4),(4,5),(5,5)
    const piece = makePiece({ type: "O", x: 4, y: 4 });
    const result = lockPiece(piece, board);
    expect(result[4][4]).toBe(1);
    expect(result[4][5]).toBe(1);
    expect(result[5][4]).toBe(1);
    expect(result[5][5]).toBe(1);
    // Other cells unchanged
    expect(result[0][0]).toBe(0);
    expect(result[19][9]).toBe(0);
  });
});

describe("clearLines", () => {
  it("on a board with one fully-filled bottom row returns lines=1, rows=[19], top padded", () => {
    const board = createEmptyBoard();
    // Fill the bottom row (y=19)
    for (let x = 0; x < BOARD_WIDTH; x++) {
      board[19][x] = 1;
    }
    const result = clearLines(board);
    expect(result.lines).toBe(1);
    expect(result.rows).toEqual([19]);
    expect(result.board).toHaveLength(BOARD_HEIGHT);
    // Top row should be empty (padded)
    expect(result.board[0].every((c) => c === 0)).toBe(true);
    // The cleared row should be gone — new row 19 should be empty
    expect(result.board[19].every((c) => c === 0)).toBe(true);
  });

  it("on a board with 4 fully-filled bottom rows returns lines=4", () => {
    const board = createEmptyBoard();
    for (let y = 16; y < 20; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        board[y][x] = 1;
      }
    }
    const result = clearLines(board);
    expect(result.lines).toBe(4);
    expect(result.rows).toEqual([16, 17, 18, 19]);
    expect(result.board).toHaveLength(BOARD_HEIGHT);
    // All rows should now be empty
    for (const row of result.board) {
      expect(row.every((c) => c === 0)).toBe(true);
    }
  });

  it("on a board with no full rows returns lines=0 and the same board", () => {
    const board = createEmptyBoard();
    board[10][3] = 1;
    const result = clearLines(board);
    expect(result.lines).toBe(0);
    expect(result.rows).toEqual([]);
    expect(result.board[10][3]).toBe(1);
    expect(result.board).toHaveLength(BOARD_HEIGHT);
  });
});
