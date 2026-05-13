import { describe, it, expect } from "vitest";
import {
  SHAPES,
  spawnPiece,
  cellsOf,
  getShape,
  type TetrominoType,
  type Rotation,
} from "../src/game/tetromino.js";

const ALL_TYPES: TetrominoType[] = ["I", "O", "T", "S", "Z", "J", "L"];
const ALL_ROTATIONS: Rotation[] = [0, 1, 2, 3];

describe("SHAPES — every rotation has exactly 4 filled cells", () => {
  for (const type of ALL_TYPES) {
    for (const rotation of ALL_ROTATIONS) {
      it(`${type} rotation ${rotation}`, () => {
        const matrix = SHAPES[type][rotation];
        let count = 0;
        for (const row of matrix) {
          for (const cell of row) {
            count += cell;
          }
        }
        expect(count).toBe(4);
      });
    }
  }
});

describe("SHAPES — matrices are square", () => {
  for (const type of ALL_TYPES) {
    for (const rotation of ALL_ROTATIONS) {
      it(`${type} rotation ${rotation} is square`, () => {
        const matrix = SHAPES[type][rotation];
        const size = matrix.length;
        for (const row of matrix) {
          expect(row.length).toBe(size);
        }
      });
    }
  }
});

describe("spawnPiece", () => {
  it("I spawns at x=3", () => {
    expect(spawnPiece("I").x).toBe(3);
  });

  it("all pieces spawn at x=3", () => {
    for (const type of ALL_TYPES) {
      expect(spawnPiece(type).x).toBe(3);
    }
  });

  it("all pieces spawn at rotation 0", () => {
    for (const type of ALL_TYPES) {
      expect(spawnPiece(type).rotation).toBe(0);
    }
  });

  it("all pieces spawn at y=0", () => {
    for (const type of ALL_TYPES) {
      expect(spawnPiece(type).y).toBe(0);
    }
  });
});

describe("cellsOf", () => {
  it("returns exactly 4 cells for every type at spawn", () => {
    for (const type of ALL_TYPES) {
      const piece = spawnPiece(type);
      const cells = cellsOf(piece);
      expect(cells).toHaveLength(4);
    }
  });

  it("returns 4 distinct (x, y) pairs", () => {
    for (const type of ALL_TYPES) {
      const piece = spawnPiece(type);
      const cells = cellsOf(piece);
      const unique = new Set(cells.map((c) => `${c.x},${c.y}`));
      expect(unique.size).toBe(4);
    }
  });

  it("I-piece spawn cells are offset by piece position", () => {
    const piece = spawnPiece("I");
    const cells = cellsOf(piece);
    // All cells should have x in range [3, 6] (piece.x=3, matrix width=4)
    for (const c of cells) {
      expect(c.x).toBeGreaterThanOrEqual(3);
      expect(c.x).toBeLessThanOrEqual(6);
    }
  });

  it("cellsOf matches getShape filled positions", () => {
    for (const type of ALL_TYPES) {
      const piece = spawnPiece(type);
      const matrix = getShape(piece);
      const expected: Array<{ x: number; y: number }> = [];
      for (let row = 0; row < matrix.length; row++) {
        for (let col = 0; col < matrix[row].length; col++) {
          if (matrix[row][col] === 1) {
            expected.push({ x: piece.x + col, y: piece.y + row });
          }
        }
      }
      expect(cellsOf(piece)).toEqual(expected);
    }
  });
});
