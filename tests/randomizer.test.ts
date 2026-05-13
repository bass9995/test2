import { describe, it, expect } from "vitest";
import { SevenBagRandomizer, type RNG } from "../src/game/randomizer.js";
import type { TetrominoType } from "../src/game/tetromino.js";

// ---------------------------------------------------------------------------
// Deterministic RNG — mulberry32
// https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
// ---------------------------------------------------------------------------
function mulberry32(seed: number): RNG {
  let s = seed;
  return {
    next(): number {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let z = Math.imul(s ^ (s >>> 15), 1 | s);
      z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
      return ((z ^ (z >>> 14)) >>> 0) / 0x100000000;
    },
  };
}

const ALL_TYPES: TetrominoType[] = ["I", "O", "T", "S", "Z", "J", "L"];

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("SevenBagRandomizer — single bag contains exactly one of each type", () => {
  it("first 7 pieces contain each type exactly once", () => {
    const rng = mulberry32(0xdeadbeef);
    const rand = new SevenBagRandomizer(rng);
    const drawn: TetrominoType[] = [];
    for (let i = 0; i < 7; i++) {
      drawn.push(rand.next());
    }
    const counts = new Map<TetrominoType, number>();
    for (const t of ALL_TYPES) counts.set(t, 0);
    for (const t of drawn) counts.set(t, (counts.get(t) ?? 0) + 1);
    for (const t of ALL_TYPES) {
      expect(counts.get(t), `${t} count in first bag`).toBe(1);
    }
  });

  it("second bag of 7 also contains each type exactly once", () => {
    const rng = mulberry32(0xcafebabe);
    const rand = new SevenBagRandomizer(rng);
    // consume first bag
    for (let i = 0; i < 7; i++) rand.next();
    const drawn: TetrominoType[] = [];
    for (let i = 0; i < 7; i++) {
      drawn.push(rand.next());
    }
    const counts = new Map<TetrominoType, number>();
    for (const t of ALL_TYPES) counts.set(t, 0);
    for (const t of drawn) counts.set(t, (counts.get(t) ?? 0) + 1);
    for (const t of ALL_TYPES) {
      expect(counts.get(t), `${t} count in second bag`).toBe(1);
    }
  });
});

describe("SevenBagRandomizer — AC-2 distribution over 1000 pieces", () => {
  it("each type appears 142 or 143 times in 1000 draws", () => {
    const rng = mulberry32(0x12345678);
    const rand = new SevenBagRandomizer(rng);
    const counts = new Map<TetrominoType, number>();
    for (const t of ALL_TYPES) counts.set(t, 0);

    for (let i = 0; i < 1000; i++) {
      const t = rand.next();
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }

    // 1000 / 7 = 142.857…  Each type must be 142 or 143.
    for (const t of ALL_TYPES) {
      const c = counts.get(t) ?? 0;
      expect(c, `${t} count`).toBeGreaterThanOrEqual(142);
      expect(c, `${t} count`).toBeLessThanOrEqual(143);
    }

    // Total must be exactly 1000.
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    expect(total).toBe(1000);
  });
});

describe("SevenBagRandomizer — preview does not consume the queue", () => {
  it("preview(5) returns same 5 types as the next 5 next() calls", () => {
    const rng = mulberry32(0xabcdef01);
    const rand = new SevenBagRandomizer(rng);

    const previewed = rand.preview(5);
    expect(previewed).toHaveLength(5);

    const drawn: TetrominoType[] = [];
    for (let i = 0; i < 5; i++) {
      drawn.push(rand.next());
    }

    expect(drawn).toEqual(previewed);
  });

  it("preview(7) does not consume any pieces", () => {
    const rng = mulberry32(0xfeedface);
    const rand = new SevenBagRandomizer(rng);

    const previewed = rand.preview(7);
    expect(previewed).toHaveLength(7);

    const drawn: TetrominoType[] = [];
    for (let i = 0; i < 7; i++) {
      drawn.push(rand.next());
    }

    expect(drawn).toEqual(previewed);
  });

  it("calling preview multiple times returns the same result", () => {
    const rng = mulberry32(0x11223344);
    const rand = new SevenBagRandomizer(rng);

    const first = rand.preview(5);
    const second = rand.preview(5);
    expect(first).toEqual(second);
  });

  it("preview returns only valid TetrominoType values", () => {
    const rng = mulberry32(0x99aabbcc);
    const rand = new SevenBagRandomizer(rng);
    const valid = new Set<string>(ALL_TYPES);
    const previewed = rand.preview(14);
    for (const t of previewed) {
      expect(valid.has(t)).toBe(true);
    }
  });
});
