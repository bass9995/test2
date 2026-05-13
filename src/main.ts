// Korean Honey Cookie Puzzle — entry point.
// Wires keyboard input, game state, canvas renderer, audio, and persistence
// into a single requestAnimationFrame loop.

import { GameState } from "./game/gameState.js";
import type { TickEvents } from "./game/gameState.js";
import { CanvasRenderer } from "./render/renderer.js";
import type { CharacterKey } from "./render/palette.js";
import { KeyboardController } from "./input/keyboard.js";
import { AudioManager } from "./audio/audio.js";
import { HighScoreStore, SettingsStore } from "./persistence/storage.js";
import { computeScore } from "./game/score.js";

interface UIRefs {
  score: HTMLElement;
  level: HTMLElement;
  lines: HTMLElement;
  highscore: HTMLElement;
  status: HTMLElement;
}

function getUIRefs(): UIRefs {
  const get = (id: string): HTMLElement => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing UI element: #${id}`);
    return el;
  };
  return {
    score: get("score"),
    level: get("level"),
    lines: get("lines"),
    highscore: get("highscore"),
    status: get("status"),
  };
}

function start(): void {
  const canvas = document.getElementById("game");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("Canvas element #game not found");
  }
  const ui = getUIRefs();

  const renderer = new CanvasRenderer(canvas);
  // canvas dimensions are set inside the renderer; sync the element size attribute too
  canvas.width = renderer.width;
  canvas.height = renderer.height;

  const settingsStore = new SettingsStore();
  const settings = settingsStore.load();

  const audio = new AudioManager();
  audio.setVolume("bgm", settings.bgmVolume);
  audio.setVolume("sfx", settings.sfxVolume);

  const highScoreStore = new HighScoreStore();
  const top = highScoreStore.load()[0];
  ui.highscore.textContent = String(top?.score ?? 0);

  const game = new GameState();
  let totalScore = 0;
  let comboCount = 0;
  let lastWasTetris = false;
  // Single-character v1.0 — honey-yakgwa as signature
  const activeCharacter: CharacterKey = "honey";

  const keyboard = new KeyboardController(window);
  keyboard.on("moveLeft", () => game.moveLeft());
  keyboard.on("moveRight", () => game.moveRight());
  keyboard.on("softDrop", () => game.softDrop());
  keyboard.on("hardDrop", () => {
    const ev = game.hardDrop();
    handleEvents(ev);
  });
  keyboard.on("rotateCW", () => game.rotate("CW"));
  keyboard.on("rotateCCW", () => game.rotate("CCW"));
  keyboard.on("hold", () => game.hold());
  keyboard.on("pause", () => {
    if (game.getIsPaused()) {
      game.resume();
      ui.status.textContent = "재개";
    } else {
      game.pause();
      ui.status.textContent = "일시정지";
    }
  });

  function handleEvents(ev: TickEvents): void {
    if (ev.linesCleared > 0) {
      comboCount += 1;
      const isB2B = lastWasTetris && ev.linesCleared === 4;
      const points = computeScore({
        linesCleared: ev.linesCleared,
        level: game.getLevel(),
        comboCount,
        activeCharacter: "honey-yakgwa",
        isB2B,
        isPerfectClear: false, // perfect-clear detection deferred to gameState refinement
      });
      totalScore += points;
      lastWasTetris = ev.linesCleared === 4;
      audio.play("clear");
    } else if (ev.locked) {
      comboCount = 0;
      audio.play("lock");
    }
    if (ev.gameOver) {
      const updated = highScoreStore.add(totalScore);
      ui.highscore.textContent = String(updated[0]?.score ?? 0);
      ui.status.textContent = "게임 오버 — Enter 키로 재시작";
      audio.play("gameover");
    }
  }

  // Restart on Enter (only when game over)
  window.addEventListener("keydown", (e) => {
    if (e.code === "Enter" && game.getIsGameOver()) {
      game.reset();
      totalScore = 0;
      comboCount = 0;
      lastWasTetris = false;
      ui.status.textContent = "준비됨";
    }
  });

  // requestAnimationFrame loop
  let last = performance.now();
  function loop(now: number): void {
    const delta = Math.min(50, now - last); // cap delta to avoid huge jumps on tab unfocus
    last = now;

    keyboard.tick(now);
    if (!game.getIsPaused() && !game.getIsGameOver()) {
      const ev = game.tick(delta);
      handleEvents(ev);
    }

    // Render
    renderer.clear();
    const snap = game.snapshot();
    renderer.drawBoard(snap.board, activeCharacter);
    if (snap.current) {
      renderer.drawPiece(snap.current, activeCharacter);
      if (snap.ghostY !== null) {
        renderer.drawGhost(snap.current, snap.ghostY);
      }
    }
    renderer.drawNext(snap.nextQueue, activeCharacter);
    renderer.drawHold(snap.held, activeCharacter);

    ui.score.textContent = String(totalScore);
    ui.level.textContent = String(snap.level);
    ui.lines.textContent = String(snap.totalLinesCleared);

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
