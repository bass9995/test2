import { describe, it, expect, vi, beforeEach } from "vitest";
import { KeyboardController } from "../src/input/keyboard.js";

function createTarget(): EventTarget {
  return new EventTarget();
}

describe("KeyboardController", () => {
  it("fires moveLeft on ArrowLeft keydown", () => {
    const target = createTarget();
    const ctrl = new KeyboardController(target);
    const handler = vi.fn();
    ctrl.on("moveLeft", handler);
    ctrl.__dispatchKeyDown("ArrowLeft");
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("fires moveRight on ArrowRight keydown", () => {
    const target = createTarget();
    const ctrl = new KeyboardController(target);
    const handler = vi.fn();
    ctrl.on("moveRight", handler);
    ctrl.__dispatchKeyDown("ArrowRight");
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("fires hardDrop on Space, rotateCW on ArrowUp, hold on KeyC, pause on Escape", () => {
    const target = createTarget();
    const ctrl = new KeyboardController(target);
    const calls: string[] = [];
    ctrl.on("hardDrop", () => calls.push("hardDrop"));
    ctrl.on("rotateCW", () => calls.push("rotateCW"));
    ctrl.on("rotateCCW", () => calls.push("rotateCCW"));
    ctrl.on("hold", () => calls.push("hold"));
    ctrl.on("pause", () => calls.push("pause"));
    ctrl.on("softDrop", () => calls.push("softDrop"));
    ctrl.__dispatchKeyDown("Space");
    ctrl.__dispatchKeyDown("ArrowUp");
    ctrl.__dispatchKeyDown("KeyZ");
    ctrl.__dispatchKeyDown("KeyC");
    ctrl.__dispatchKeyDown("Escape");
    ctrl.__dispatchKeyDown("ArrowDown");
    expect(calls).toEqual(["hardDrop", "rotateCW", "rotateCCW", "hold", "pause", "softDrop"]);
  });

  describe("DAS", () => {
    let nowMs = 0;
    const now = () => nowMs;

    beforeEach(() => { nowMs = 0; });

    it("does not auto-repeat before the DAS delay", () => {
      const target = createTarget();
      const ctrl = new KeyboardController(target, { now, das: { delayMs: 167, repeatMs: 33 } });
      const handler = vi.fn();
      ctrl.on("moveLeft", handler);
      ctrl.__dispatchKeyDown("ArrowLeft");
      // initial press = 1 call
      expect(handler).toHaveBeenCalledTimes(1);
      nowMs = 100;
      ctrl.tick();
      expect(handler).toHaveBeenCalledTimes(1);
      nowMs = 166;
      ctrl.tick();
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it("auto-repeats after the DAS delay at repeatMs intervals", () => {
      const target = createTarget();
      const ctrl = new KeyboardController(target, { now, das: { delayMs: 167, repeatMs: 33 } });
      const handler = vi.fn();
      ctrl.on("moveLeft", handler);
      nowMs = 0;
      ctrl.__dispatchKeyDown("ArrowLeft");
      expect(handler).toHaveBeenCalledTimes(1); // initial

      nowMs = 167;
      ctrl.tick(); // first repeat
      expect(handler).toHaveBeenCalledTimes(2);

      nowMs = 200; // 33ms later
      ctrl.tick(); // second repeat
      expect(handler).toHaveBeenCalledTimes(3);

      nowMs = 232; // 32ms later — not yet enough for another
      ctrl.tick();
      expect(handler).toHaveBeenCalledTimes(3);

      nowMs = 233; // 33ms cumulative -> next repeat
      ctrl.tick();
      expect(handler).toHaveBeenCalledTimes(4);
    });

    it("stops repeating on keyup", () => {
      const target = createTarget();
      const ctrl = new KeyboardController(target, { now, das: { delayMs: 167, repeatMs: 33 } });
      const handler = vi.fn();
      ctrl.on("moveLeft", handler);
      ctrl.__dispatchKeyDown("ArrowLeft");
      nowMs = 200;
      ctrl.tick();
      expect(handler.mock.calls.length).toBeGreaterThanOrEqual(2);
      const afterRepeat = handler.mock.calls.length;
      ctrl.__dispatchKeyUp("ArrowLeft");
      nowMs = 1000;
      ctrl.tick();
      expect(handler.mock.calls.length).toBe(afterRepeat);
    });
  });

  it("pause toggle is fired once per keydown (not on keyup)", () => {
    const target = createTarget();
    const ctrl = new KeyboardController(target);
    const handler = vi.fn();
    ctrl.on("pause", handler);
    ctrl.__dispatchKeyDown("Escape");
    ctrl.__dispatchKeyUp("Escape");
    ctrl.__dispatchKeyDown("Escape");
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it("custom bindings override defaults", () => {
    const target = createTarget();
    const ctrl = new KeyboardController(target, { bindings: { moveLeft: "KeyA", moveRight: "KeyD" } });
    const left = vi.fn(), right = vi.fn();
    ctrl.on("moveLeft", left);
    ctrl.on("moveRight", right);
    ctrl.__dispatchKeyDown("KeyA");
    ctrl.__dispatchKeyDown("KeyD");
    ctrl.__dispatchKeyDown("ArrowLeft"); // no longer mapped
    expect(left).toHaveBeenCalledTimes(1);
    expect(right).toHaveBeenCalledTimes(1);
  });

  it("destroy removes listeners", () => {
    const target = createTarget();
    const ctrl = new KeyboardController(target);
    const handler = vi.fn();
    ctrl.on("moveLeft", handler);
    ctrl.destroy();
    ctrl.__dispatchKeyDown("ArrowLeft");
    expect(handler).not.toHaveBeenCalled();
  });
});
