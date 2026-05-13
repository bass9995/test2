import { describe, it, expect } from "vitest";
import { HoldQueue } from "../src/game/hold.js";

describe("HoldQueue", () => {
  it("starts with getHeld() === null and isUsedThisTurn() === false", () => {
    const hq = new HoldQueue();
    expect(hq.getHeld()).toBeNull();
    expect(hq.isUsedThisTurn()).toBe(false);
  });

  it("first swap(T, I) returns { toSpawn: I, newHeld: T } and marks used", () => {
    const hq = new HoldQueue();
    const result = hq.swap("T", "I");
    expect(result).toEqual({ toSpawn: "I", newHeld: "T" });
    expect(hq.isUsedThisTurn()).toBe(true);
    expect(hq.getHeld()).toBe("T");
  });

  it("second swap call this turn returns null", () => {
    const hq = new HoldQueue();
    hq.swap("T", "I");
    const result = hq.swap("S", "Z");
    expect(result).toBeNull();
  });

  it("after onPieceLocked, swap with something held returns { toSpawn: held, newHeld: current }", () => {
    const hq = new HoldQueue();
    // First swap: hold T, spawn I
    hq.swap("T", "I");
    expect(hq.getHeld()).toBe("T");

    // Lock piece — allow hold again
    hq.onPieceLocked();
    expect(hq.isUsedThisTurn()).toBe(false);

    // Second swap: current is Z, held is T → toSpawn: T, newHeld: Z
    const result = hq.swap("Z", "S");
    expect(result).toEqual({ toSpawn: "T", newHeld: "Z" });
    expect(hq.getHeld()).toBe("Z");
  });

  it("reset() clears held back to null and resets usedThisTurn", () => {
    const hq = new HoldQueue();
    hq.swap("T", "I");
    hq.reset();
    expect(hq.getHeld()).toBeNull();
    expect(hq.isUsedThisTurn()).toBe(false);
  });
});
