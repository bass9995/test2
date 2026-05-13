import type { Tetromino, TetrominoType } from "../game/tetromino.js";
import type { Board } from "../game/rotation.js";
import { cellsOf, getShape } from "../game/tetromino.js";
import { BOARD_WIDTH, BOARD_HEIGHT } from "../game/constants.js";
import { CHAR_PALETTE, UI_PALETTE, type CharacterKey } from "./palette.js";

export interface RendererOptions {
  cellSize?: number;       // default 32
  sidePanelCells?: number; // default 5
}

const DEFAULT_CELL_SIZE = 32;
const DEFAULT_SIDE_PANEL_CELLS = 5;

export function computeCanvasSize(opts?: RendererOptions): { width: number; height: number } {
  const cs = opts?.cellSize ?? DEFAULT_CELL_SIZE;
  const sp = opts?.sidePanelCells ?? DEFAULT_SIDE_PANEL_CELLS;
  return {
    width: (BOARD_WIDTH + sp) * cs,
    height: BOARD_HEIGHT * cs,
  };
}

export class CanvasRenderer {
  readonly width: number;
  readonly height: number;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly cellSize: number;

  constructor(canvas: HTMLCanvasElement, opts?: RendererOptions) {
    this.cellSize = opts?.cellSize ?? DEFAULT_CELL_SIZE;

    const size = computeCanvasSize(opts);
    this.width = size.width;
    this.height = size.height;

    canvas.width = this.width;
    canvas.height = this.height;

    const ctx = canvas.getContext("2d");
    if (ctx === null) {
      throw new Error("2D context unavailable");
    }
    this.ctx = ctx;
  }

  /**
   * Draw a single cell with fill, lattice pattern, and border.
   */
  private drawCell(
    bx: number,
    by: number,
    fill: string,
    lattice: string,
    border: string,
  ): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const px = bx * cs;
    const py = by * cs;

    // Fill
    ctx.fillStyle = fill;
    ctx.fillRect(px, py, cs, cs);

    // Lattice: 2 horizontal + 2 vertical inner lines at quarter intervals
    ctx.strokeStyle = lattice;
    ctx.lineWidth = 1;
    const q = cs / 4;

    ctx.beginPath();
    // Horizontal lines at 1/4 and 2/4 (mid) — spec says 2H + 2V at quarter intervals
    ctx.moveTo(px, py + q);
    ctx.lineTo(px + cs, py + q);
    ctx.moveTo(px, py + q * 2);
    ctx.lineTo(px + cs, py + q * 2);
    // Vertical lines at 1/4 and 2/4
    ctx.moveTo(px + q, py);
    ctx.lineTo(px + q, py + cs);
    ctx.moveTo(px + q * 2, py);
    ctx.lineTo(px + q * 2, py + cs);
    ctx.stroke();

    // Border
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, cs, cs);
  }

  /**
   * Draw an empty cell with the grid styling.
   */
  private drawEmptyCell(bx: number, by: number): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const px = bx * cs;
    const py = by * cs;

    ctx.fillStyle = UI_PALETTE.empty;
    ctx.fillRect(px, py, cs, cs);

    ctx.strokeStyle = UI_PALETTE.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, cs, cs);
  }

  drawBoard(board: Board, characterKey: CharacterKey): void {
    const color = CHAR_PALETTE[characterKey];
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        if (board[y][x] === 1) {
          this.drawCell(x, y, color.fill, color.lattice, color.border);
        } else {
          this.drawEmptyCell(x, y);
        }
      }
    }
  }

  drawPiece(piece: Tetromino, characterKey: CharacterKey): void {
    const color = CHAR_PALETTE[characterKey];
    for (const cell of cellsOf(piece)) {
      if (cell.y >= 0 && cell.y < BOARD_HEIGHT && cell.x >= 0 && cell.x < BOARD_WIDTH) {
        this.drawCell(cell.x, cell.y, color.fill, color.lattice, color.border);
      }
    }
  }

  drawGhost(piece: Tetromino, ghostY: number): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const cells = cellsOf(piece);
    const dy = ghostY - piece.y;

    ctx.strokeStyle = UI_PALETTE.ghost;
    ctx.lineWidth = 1;

    for (const cell of cells) {
      const gx = cell.x;
      const gy = cell.y + dy;
      if (gy >= 0 && gy < BOARD_HEIGHT && gx >= 0 && gx < BOARD_WIDTH) {
        ctx.strokeRect(gx * cs, gy * cs, cs, cs);
      }
    }
  }

  drawNext(queue: ReadonlyArray<TetrominoType>, characterKeyForPreview: CharacterKey): void {
    const color = CHAR_PALETTE[characterKeyForPreview];
    const cs = Math.floor(this.cellSize / 2);
    const panelOffsetX = BOARD_WIDTH * this.cellSize;
    const ctx = this.ctx;

    const limit = Math.min(queue.length, 5);
    for (let i = 0; i < limit; i++) {
      const type = queue[i];
      const shape = getShape({ type, rotation: 0 });
      const previewY = i * (cs * 3 + 4);

      for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
          if (shape[row][col] === 1) {
            const px = panelOffsetX + col * cs;
            const py = previewY + row * cs;

            ctx.fillStyle = color.fill;
            ctx.fillRect(px, py, cs, cs);

            ctx.strokeStyle = color.border;
            ctx.lineWidth = 1;
            ctx.strokeRect(px, py, cs, cs);
          }
        }
      }
    }
  }

  drawHold(held: TetrominoType | null, characterKeyForPreview: CharacterKey): void {
    if (held === null) return;

    const color = CHAR_PALETTE[characterKeyForPreview];
    const cs = Math.floor(this.cellSize / 2);
    const panelOffsetX = BOARD_WIDTH * this.cellSize;
    const panelOffsetY = Math.floor(this.cellSize * 4);
    const ctx = this.ctx;

    const shape = getShape({ type: held, rotation: 0 });

    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col] === 1) {
          const px = panelOffsetX + col * cs;
          const py = panelOffsetY + row * cs;

          ctx.fillStyle = color.fill;
          ctx.fillRect(px, py, cs, cs);

          ctx.strokeStyle = color.border;
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, cs, cs);
        }
      }
    }
  }

  drawClearAnimation(rows: ReadonlyArray<number>, progress: number, characterKey: CharacterKey): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const color = CHAR_PALETTE[characterKey];
    const isHoney = characterKey === "honey";

    const alpha = isHoney
      ? Math.max(0, Math.sin(progress * Math.PI))
      : Math.max(0, 1 - progress);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color.glow;

    for (const row of rows) {
      ctx.fillRect(0, row * cs, BOARD_WIDTH * cs, cs);
    }

    ctx.restore();
  }

  clear(): void {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }
}
