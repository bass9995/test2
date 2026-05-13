import { describe, it, expect, beforeEach, vi } from "vitest";
import { CHAR_PALETTE, UI_PALETTE, type CharacterKey } from "../src/render/palette.js";
import { CanvasRenderer, computeCanvasSize } from "../src/render/renderer.js";
import { spawnPiece } from "../src/game/tetromino.js";
import { createEmptyBoard } from "../src/game/playfield.js";

const FORBIDDEN = ["#00ffff", "#ffff00", "#800080", "#00ff00", "#ff0000", "#0000ff", "#ffa500"];

function installCanvasStub() {
  // jsdom may not provide a 2D context; install a no-op mock
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    setLineDash: vi.fn(),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    globalAlpha: 1,
  })) as any;
}

describe("CHAR_PALETTE", () => {
  it("has exactly 7 entries", () => {
    expect(Object.keys(CHAR_PALETTE)).toHaveLength(7);
  });

  it("has all expected character keys", () => {
    const keys = ["honey", "sesame", "jujube", "pine", "cinnamon", "yuja", "plain"] satisfies CharacterKey[];
    for (const k of keys) expect(CHAR_PALETTE).toHaveProperty(k);
  });

  it("does not use forbidden tetris-standard colors in any slot", () => {
    for (const [key, color] of Object.entries(CHAR_PALETTE)) {
      const slots = [color.fill, color.lattice, color.border, color.glow];
      for (const c of slots) {
        expect(FORBIDDEN, `${key} uses forbidden color ${c}`).not.toContain(c.toLowerCase());
      }
    }
  });
});

describe("UI_PALETTE", () => {
  it("does not use forbidden colors", () => {
    const slots = [UI_PALETTE.background, UI_PALETTE.empty, UI_PALETTE.grid, UI_PALETTE.ghost, UI_PALETTE.text];
    for (const c of slots) expect(FORBIDDEN).not.toContain(c.toLowerCase());
  });
});

describe("CanvasRenderer (jsdom + canvas stub)", () => {
  beforeEach(() => installCanvasStub());

  it("instantiates with canvas without throwing", () => {
    const canvas = document.createElement("canvas");
    expect(() => new CanvasRenderer(canvas)).not.toThrow();
  });

  it("computeCanvasSize matches actual canvas size", () => {
    const canvas = document.createElement("canvas");
    new CanvasRenderer(canvas);
    const expected = computeCanvasSize();
    expect(canvas.width).toBe(expected.width);
    expect(canvas.height).toBe(expected.height);
  });

  it("drawBoard / drawPiece / drawGhost / drawClearAnimation do not throw", () => {
    const canvas = document.createElement("canvas");
    const r = new CanvasRenderer(canvas);
    const board = createEmptyBoard();
    const piece = spawnPiece("T");
    expect(() => r.drawBoard(board, "honey")).not.toThrow();
    expect(() => r.drawPiece(piece, "honey")).not.toThrow();
    expect(() => r.drawGhost(piece, 18)).not.toThrow();
    expect(() => r.drawClearAnimation([19], 0.5, "honey")).not.toThrow();
    expect(() => r.drawNext(["I", "O", "T", "S", "Z"], "honey")).not.toThrow();
    expect(() => r.drawHold("L", "honey")).not.toThrow();
    expect(() => r.drawHold(null, "honey")).not.toThrow();
    expect(() => r.clear()).not.toThrow();
  });
});
