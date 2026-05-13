import { describe, it, expect } from "vitest";
import { tryRotate, collides, type Board } from "../src/game/rotation.js";
import { spawnPiece } from "../src/game/tetromino.js";
import type { Tetromino, Rotation } from "../src/game/tetromino.js";

// ---------------------------------------------------------------------------
// Board helpers
// ---------------------------------------------------------------------------

/** Creates an empty 10-wide, 20-tall board. */
function emptyBoard(): Board {
  return Array.from({ length: 20 }, () => Array(10).fill(0) as (0 | 1)[]) as Board;
}

/**
 * Clones an empty board and sets specific cells to 1.
 * cells is an array of [col, row] pairs (x, y in board coordinates).
 */
function boardWithCells(cells: Array<[number, number]>): Board {
  const b = Array.from({ length: 20 }, () => Array(10).fill(0) as (0 | 1)[]);
  for (const [x, y] of cells) {
    (b[y] as (0 | 1)[])[x] = 1;
  }
  return b as Board;
}

// ---------------------------------------------------------------------------
// Test 1: T-piece CW rotation on empty board — no kick needed
// ---------------------------------------------------------------------------

describe("tryRotate — T-piece CW on empty board", () => {
  it("succeeds at offset (0,0): rotation becomes 1, x/y unchanged", () => {
    const board = emptyBoard();
    // spawnPiece gives x=3, y=0, rotation=0
    const piece = spawnPiece("T");
    const result = tryRotate(piece, "CW", board);

    expect(result).not.toBeNull();
    expect(result!.rotation).toBe(1);
    expect(result!.x).toBe(piece.x);
    expect(result!.y).toBe(piece.y);
  });
});

// ---------------------------------------------------------------------------
// Test 2: Full CW cycle returns to spawn rotation
// ---------------------------------------------------------------------------

describe("tryRotate — full CW cycle", () => {
  it("T-piece rotated CW four times returns to rotation 0", () => {
    const board = emptyBoard();
    let piece: Tetromino = spawnPiece("T");

    for (let i = 0; i < 4; i++) {
      const next = tryRotate(piece, "CW", board);
      expect(next).not.toBeNull();
      piece = next!;
    }

    expect(piece.rotation).toBe(0 as Rotation);
  });

  it("I-piece rotated CW four times returns to rotation 0", () => {
    const board = emptyBoard();
    let piece: Tetromino = spawnPiece("I");

    for (let i = 0; i < 4; i++) {
      const next = tryRotate(piece, "CW", board);
      expect(next).not.toBeNull();
      piece = next!;
    }

    expect(piece.rotation).toBe(0 as Rotation);
  });
});

// ---------------------------------------------------------------------------
// Test 3: Wall kick — T-piece forced to use a non-zero kick offset
//
// Scenario: T at rotation 3, x=0, y=5. Attempting CW → rotation 0.
// 3->0 JLSTZ kick offsets (dx, dy_wiki): (0,0),(-1,0),(-1,-1),(0,2),(-1,2)
// Board offsets applied as (dx, -dy_wiki):
//
// Kick (0,0wiki): pos(0,5), rotation-0 cells: (1,5),(0,6),(1,6),(2,6)
//   Block (2,6) → collides. ✗
// Kick (-1,0wiki): pos(-1,5), rotation-0 cells include x=-1 → out of bounds. ✗
// Kick (-1,-1wiki): pos(-1,6), x=-1 → out of bounds. ✗
// Kick (0,2wiki): board dy = -2, so pos(0, 5-2)=(0,3).
//   rotation-0 cells: (1,3),(0,4),(1,4),(2,4) — nothing blocked → SUCCESS.
//   Result: rotation=0, x=0, y=3.
// ---------------------------------------------------------------------------

describe("tryRotate — wall kick selects non-zero offset", () => {
  it("T-piece rotation 3->0 uses (0,2wiki) kick when (0,0) blocked and others OOB", () => {
    // Block (2,6) so that kick (0,0) fails. Kicks (-1,0) and (-1,-1) are OOB.
    // Kick (0,2wiki) → board pos (0,3) → rotation-0 cells clear → selected.
    const board = boardWithCells([
      [2, 6],
    ]);

    const piece: Tetromino = {
      type: "T",
      rotation: 3,
      x: 0,
      y: 5,
    };

    const result = tryRotate(piece, "CW", board);

    expect(result).not.toBeNull();
    expect(result!.rotation).toBe(0 as Rotation);
    expect(result!.x).toBe(0);
    // Kick (0,2wiki): board dy = -dy_wiki = -2, so y = 5 + (-2) = 3
    expect(result!.y).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// Test 4: I-piece kick at the floor
//
// Scenario: I-piece at rotation 1 (vertical), x=3, y=16.
// Rotation-1 matrix (4x4):
//   [0,0,1,0]  → (5,16)
//   [0,0,1,0]  → (5,17)
//   [0,0,1,0]  → (5,18)
//   [0,0,1,0]  → (5,19)
//
// Attempt CW → rotation 2. The 1->2 I kicks are:
//   (0,0), (-1,0), (2,0), (-1,2), (2,-1)  [Wiki, dy negated for board]
//
// Rotation-2 matrix (4x4):
//   [0,0,0,0]
//   [0,0,0,0]
//   [1,1,1,1]
//   [0,0,0,0]
// At x=3, y=16: cells (3,18),(4,18),(5,18),(6,18)
// Board has row 19 full to simulate floor. Row 18 free.
// (0,0): y=16, row 18 free → no collision → SUCCESS immediately.
//
// For a more interesting test, we place the piece at y=17 (bottom rows 17-20,
// but row 20 is out of bounds). Let's put i at y=17, rotation=1:
//   cells: (5,17),(5,18),(5,19),(5,20) — row 20 is out of bounds!
// So this piece already collides. Let's try y=16 but block the natural pos.
//
// Better: place I at rotation 1, x=3, y=15. cells: (5,15),(5,16),(5,17),(5,18).
// CW to rotation 2 at (0,0): x=3, y=15, cells (3,17),(4,17),(5,17),(6,17) — clear.
// That's boring.
//
// Let's use a kick that's actually forced. Place rotation-1 I at x=6, y=16.
// Rotation-1 cells: col=6+2=8, rows 16-19 → (8,16),(8,17),(8,18),(8,19). Fine.
// CW to rotation-2 at (0,0): x=6, y=16, rotation-2 cells: (6,18),(7,18),(8,18),(9,18). Fine.
// Block those cells → kick needed.
// Block (6,18),(7,18),(8,18),(9,18).
// Kick (-1,0): x=5, y=16, cells (5,18),(6,18),(7,18),(8,18) — (6,18) blocked → fail.
// Kick (2,0): x=8, y=16, cells (8,18),(9,18),(10,18),(11,18) — x=10,11 out of bounds → fail.
// Kick (-1,2)[wiki dy=2→board -2]: x=5, y=16-(-2)=14, cells (5,16),(6,16),(7,16),(8,16) — clear → SUCCESS.
// ---------------------------------------------------------------------------

describe("tryRotate — I-piece floor kick", () => {
  it("I-piece rotation 1->2 uses (-1,2) kick when direct positions blocked", () => {
    // Block the first three kick positions for rotation 2
    const board = boardWithCells([
      // (0,0) kick: x=6,y=16 → rotation-2 row at y=18: cols 6,7,8,9
      [6, 18], [7, 18], [8, 18], [9, 18],
    ]);

    const piece: Tetromino = {
      type: "I",
      rotation: 1,
      x: 6,
      y: 16,
    };

    const result = tryRotate(piece, "CW", board);

    expect(result).not.toBeNull();
    expect(result!.rotation).toBe(2 as Rotation);
    // Kick (-1, 2) in wiki coords: dx=-1, board_dy = -2 → x=6-1=5, y=16-(-2)=14
    expect(result!.x).toBe(5);
    expect(result!.y).toBe(14);
  });
});

// ---------------------------------------------------------------------------
// Test 5: Fully blocked — all kick offsets fail → returns null
//
// T-piece at rotation 0, x=4, y=10. Attempt CW → rotation 1.
// 0->1 JLSTZ kick offsets (dx, dy_wiki): (0,0),(-1,0),(-1,1),(0,-2),(-1,-2)
// Board positions (dx, -dy_wiki):
//   kick (0,0):    pos(4,10), rot-1 cells: (5,10),(5,11),(6,11),(5,12)
//   kick (-1,0):   pos(3,10), rot-1 cells: (4,10),(4,11),(5,11),(4,12)
//   kick (-1,1):   pos(3,9),  rot-1 cells: (4,9), (4,10),(5,10),(4,11)
//   kick (0,-2):   pos(4,12), rot-1 cells: (5,12),(5,13),(6,13),(5,14)
//   kick (-1,-2):  pos(3,12), rot-1 cells: (4,12),(4,13),(5,13),(4,14)
//
// Block one cell from each group to ensure every kick collides:
//   (5,10)  → blocks kick (0,0)
//   (4,10)  → blocks kick (-1,0)
//   (4,9)   → blocks kick (-1,1)
//   (5,12)  → blocks kick (0,-2)
//   (4,12)  → blocks kick (-1,-2)
// ---------------------------------------------------------------------------

describe("tryRotate — fully blocked returns null", () => {
  it("T-piece at rotation 0 returns null when all CW kicks are blocked", () => {
    const board = boardWithCells([
      [5, 10], // blocks kick (0,0)   candidate at pos(4,10)
      [4, 10], // blocks kick (-1,0)  candidate at pos(3,10)
      [4,  9], // blocks kick (-1,1)  candidate at pos(3,9)
      [5, 12], // blocks kick (0,-2)  candidate at pos(4,12)
      [4, 12], // blocks kick (-1,-2) candidate at pos(3,12)
    ]);

    const piece: Tetromino = {
      type: "T",
      rotation: 0,
      x: 4,
      y: 10,
    };

    const result = tryRotate(piece, "CW", board);
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Test 6: O-piece "rotates" without changing position
// ---------------------------------------------------------------------------

describe("tryRotate — O-piece", () => {
  it("O-piece CW returns piece with updated rotation but same x/y", () => {
    const board = emptyBoard();
    const piece = spawnPiece("O"); // rotation=0, x=3, y=0

    const result = tryRotate(piece, "CW", board);

    expect(result).not.toBeNull();
    expect(result!.type).toBe("O");
    expect(result!.rotation).toBe(1 as Rotation);
    expect(result!.x).toBe(piece.x);
    expect(result!.y).toBe(piece.y);
  });

  it("O-piece CCW returns piece with updated rotation but same x/y", () => {
    const board = emptyBoard();
    const piece: Tetromino = { type: "O", rotation: 2, x: 5, y: 8 };

    const result = tryRotate(piece, "CCW", board);

    expect(result).not.toBeNull();
    expect(result!.rotation).toBe(1 as Rotation);
    expect(result!.x).toBe(5);
    expect(result!.y).toBe(8);
  });
});

// ---------------------------------------------------------------------------
// Test 7: collides helper — basic checks
// ---------------------------------------------------------------------------

describe("collides", () => {
  it("spawn T-piece on empty board does not collide", () => {
    const board = emptyBoard();
    const piece = spawnPiece("T");
    expect(collides(piece, board)).toBe(false);
  });

  it("piece out of bounds (x < 0) collides", () => {
    const board = emptyBoard();
    const piece: Tetromino = { type: "T", rotation: 0, x: -2, y: 5 };
    expect(collides(piece, board)).toBe(true);
  });

  it("piece out of bounds (x >= boardWidth) collides", () => {
    const board = emptyBoard();
    // T rotation 0 width is 3 cols; x=8 → rightmost cell at col 10 = out of bounds
    const piece: Tetromino = { type: "T", rotation: 0, x: 8, y: 5 };
    expect(collides(piece, board)).toBe(true);
  });

  it("piece overlapping filled cell collides", () => {
    const board = boardWithCells([[5, 1]]); // row 1, col 5
    // T spawn: x=3, y=0; rotation-0 cells: (4,0),(3,1),(4,1),(5,1)
    const piece: Tetromino = { type: "T", rotation: 0, x: 3, y: 0 };
    expect(collides(piece, board)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Test 8: CCW rotation on empty board
// ---------------------------------------------------------------------------

describe("tryRotate — CCW rotation", () => {
  it("T-piece CCW from rotation 0 goes to rotation 3", () => {
    const board = emptyBoard();
    const piece = spawnPiece("T");
    const result = tryRotate(piece, "CCW", board);

    expect(result).not.toBeNull();
    expect(result!.rotation).toBe(3 as Rotation);
    expect(result!.x).toBe(piece.x);
    expect(result!.y).toBe(piece.y);
  });

  it("full CCW cycle returns to rotation 0", () => {
    const board = emptyBoard();
    let piece: Tetromino = spawnPiece("J");

    for (let i = 0; i < 4; i++) {
      const next = tryRotate(piece, "CCW", board);
      expect(next).not.toBeNull();
      piece = next!;
    }

    expect(piece.rotation).toBe(0 as Rotation);
  });
});
