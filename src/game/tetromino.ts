/**
 * Tetromino types, SRS shape data, and piece helpers.
 *
 * Coordinate system: (0,0) is the top-left of the playfield.
 * +x is right, +y is down.
 *
 * Spawn position (spawnPiece): the bounding-box top-left is placed at x=3, y=0
 * for all pieces.  The I-piece uses a 4×4 matrix where row 0 is empty and
 * the four filled cells sit in row 1, so the visible bar spawns one cell below
 * the top of the playfield (y=1 in board coords once you add the row offset).
 * Every other piece uses a 3×3 matrix; their top row may also be empty for
 * certain rotations, but y=0 is always the matrix origin.
 */

export type TetrominoType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
export type Rotation = 0 | 1 | 2 | 3; // 0=spawn, 1=right(CW), 2=180, 3=left(CCW)
export type ShapeMatrix = ReadonlyArray<ReadonlyArray<0 | 1>>;

export interface Tetromino {
  readonly type: TetrominoType;
  readonly rotation: Rotation;
  /** Column of the matrix's top-left corner in board coordinates. */
  readonly x: number;
  /** Row of the matrix's top-left corner in board coordinates. */
  readonly y: number;
}

// ---------------------------------------------------------------------------
// SRS shape tables
// Each entry is [rotation0, rotation1, rotation2, rotation3].
// I uses 4×4, O uses 2×2, all others use 3×3.
// ---------------------------------------------------------------------------

export const SHAPES: Readonly<Record<TetrominoType, ReadonlyArray<ShapeMatrix>>> = {
  I: [
    // rotation 0 — spawn
    [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    // rotation 1 — right (CW)
    [
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
    ],
    // rotation 2 — 180
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
    ],
    // rotation 3 — left (CCW)
    [
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
    ],
  ],

  O: [
    // O is symmetric — all four rotations are identical
    [
      [1, 1],
      [1, 1],
    ],
    [
      [1, 1],
      [1, 1],
    ],
    [
      [1, 1],
      [1, 1],
    ],
    [
      [1, 1],
      [1, 1],
    ],
  ],

  T: [
    // rotation 0
    [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    // rotation 1
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 1, 0],
    ],
    // rotation 2
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    // rotation 3
    [
      [0, 1, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
  ],

  S: [
    [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 0, 1],
    ],
    [
      [0, 0, 0],
      [0, 1, 1],
      [1, 1, 0],
    ],
    [
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
  ],

  Z: [
    [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 0],
      [0, 1, 1],
    ],
    [
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0],
    ],
  ],

  J: [
    [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 1],
      [0, 1, 0],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 1],
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  ],

  L: [
    [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [0, 1, 1],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [1, 0, 0],
    ],
    [
      [1, 1, 0],
      [0, 1, 0],
      [0, 1, 0],
    ],
  ],
} as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns a new piece at the SRS spawn position for a 10-wide playfield.
 * All pieces spawn with x=3 (leftmost column of bounding box).
 * y=0 places the matrix top at row 0; for the I-piece the filled row is row 1.
 */
export function spawnPiece(type: TetrominoType): Tetromino {
  return { type, rotation: 0, x: 3, y: 0 };
}

/** Returns the ShapeMatrix for a given piece type and rotation. */
export function getShape(piece: Pick<Tetromino, "type" | "rotation">): ShapeMatrix {
  return SHAPES[piece.type][piece.rotation];
}

/**
 * Returns the absolute board coordinates of the 4 filled cells of a piece.
 * Cells with value 1 in the matrix are translated by piece.x / piece.y.
 */
export function cellsOf(piece: Tetromino): Array<{ x: number; y: number }> {
  const matrix = getShape(piece);
  const result: Array<{ x: number; y: number }> = [];
  for (let row = 0; row < matrix.length; row++) {
    for (let col = 0; col < matrix[row].length; col++) {
      if (matrix[row][col] === 1) {
        result.push({ x: piece.x + col, y: piece.y + row });
      }
    }
  }
  return result;
}
