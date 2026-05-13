import { describe, it, expect } from "vitest";
import {
  computeScore,
  computeScoreBreakdown,
  BASE_LINE_SCORE,
} from "../src/game/score.js";
import type { ScoreInput } from "../src/game/score.js";

const plain = "plain-yakgwa" as const;
const honey = "honey-yakgwa" as const;
const sesame = "sesame-yakgwa" as const;

function input(overrides: Partial<ScoreInput>): ScoreInput {
  return {
    linesCleared: 0,
    level: 1,
    comboCount: 0,
    activeCharacter: plain,
    isB2B: false,
    isPerfectClear: false,
    ...overrides,
  };
}

describe("BASE_LINE_SCORE", () => {
  it("has correct values for all line counts", () => {
    expect(BASE_LINE_SCORE[0]).toBe(0);
    expect(BASE_LINE_SCORE[1]).toBe(100);
    expect(BASE_LINE_SCORE[2]).toBe(300);
    expect(BASE_LINE_SCORE[3]).toBe(500);
    expect(BASE_LINE_SCORE[4]).toBe(800);
  });
});

describe("computeScoreBreakdown", () => {
  // Case 1: Single at level 1, no combo, plain character
  it("case 1 — single at level 1, no combo, plain: total = 100", () => {
    const bd = computeScoreBreakdown(
      input({ linesCleared: 1, level: 1, comboCount: 0 })
    );
    expect(bd.base).toBe(100);
    expect(bd.comboBonus).toBe(0);
    expect(bd.levelMultiplier).toBe(1);
    expect(bd.honeyYakgwaMultiplier).toBe(1.0);
    expect(bd.b2bMultiplier).toBe(1.0);
    expect(bd.perfectClearBonus).toBe(0);
    expect(bd.total).toBe(100);
  });

  // Case 2: Tetris at level 1, comboCount=0, plain
  it("case 2 — tetris at level 1, comboCount=0, plain: total = 800", () => {
    const bd = computeScoreBreakdown(
      input({ linesCleared: 4, level: 1, comboCount: 0 })
    );
    expect(bd.base).toBe(800);
    expect(bd.comboBonus).toBe(0);
    expect(bd.levelMultiplier).toBe(1);
    expect(bd.honeyYakgwaMultiplier).toBe(1.0);
    expect(bd.b2bMultiplier).toBe(1.0);
    expect(bd.total).toBe(800);
  });

  // Case 3: Tetris at level 5, comboCount=0, plain
  it("case 3 — tetris at level 5, comboCount=0, plain: total = 4000", () => {
    const bd = computeScoreBreakdown(
      input({ linesCleared: 4, level: 5, comboCount: 0 })
    );
    expect(bd.base).toBe(800);
    expect(bd.levelMultiplier).toBe(5);
    expect(bd.total).toBe(4000);
  });

  // Case 4: Tetris at level 1, comboCount=4, honey-yakgwa
  // base=800, comboBonus=50*(4-1)=150, honeyYakgwaMultiplier=1.5
  // total = round((800+150)*1*1.5*1.0) = round(1425) = 1425
  it("case 4 — tetris level 1, comboCount=4, honey-yakgwa: total = 1425", () => {
    const bd = computeScoreBreakdown(
      input({ linesCleared: 4, level: 1, comboCount: 4, activeCharacter: honey })
    );
    expect(bd.base).toBe(800);
    expect(bd.comboBonus).toBe(150);
    expect(bd.levelMultiplier).toBe(1);
    expect(bd.honeyYakgwaMultiplier).toBe(1.5);
    expect(bd.b2bMultiplier).toBe(1.0);
    expect(bd.perfectClearBonus).toBe(0);
    expect(bd.total).toBe(1425);
  });

  // Case 5: Tetris at level 1, comboCount=4, sesame-yakgwa (NOT honey)
  // total = round((800+150)*1*1.0*1.0) = 950
  it("case 5 — tetris level 1, comboCount=4, sesame-yakgwa: no honey bonus, total = 950", () => {
    const bd = computeScoreBreakdown(
      input({ linesCleared: 4, level: 1, comboCount: 4, activeCharacter: sesame })
    );
    expect(bd.base).toBe(800);
    expect(bd.comboBonus).toBe(150);
    expect(bd.honeyYakgwaMultiplier).toBe(1.0);
    expect(bd.total).toBe(950);
  });

  // Case 6: B2B tetris at level 2, comboCount=2, plain
  // base=800, comboBonus=50*(2-1)=50, b2bMultiplier=1.5
  // total = round((800+50)*2*1.0*1.5) = round(2550) = 2550
  it("case 6 — B2B tetris level 2, comboCount=2, plain: total = 2550", () => {
    const bd = computeScoreBreakdown(
      input({ linesCleared: 4, level: 2, comboCount: 2, isB2B: true })
    );
    expect(bd.base).toBe(800);
    expect(bd.comboBonus).toBe(50);
    expect(bd.levelMultiplier).toBe(2);
    expect(bd.honeyYakgwaMultiplier).toBe(1.0);
    expect(bd.b2bMultiplier).toBe(1.5);
    expect(bd.perfectClearBonus).toBe(0);
    expect(bd.total).toBe(2550);
  });

  // Case 7: Perfect clear single at level 1, comboCount=1, plain
  // base=100, comboBonus=50*(1-1)=0, perfectClearBonus=800
  // total = round((100+0)*1*1.0*1.0) + 800 = 900
  it("case 7 — perfect clear single level 1, comboCount=1, plain: total = 900", () => {
    const bd = computeScoreBreakdown(
      input({ linesCleared: 1, level: 1, comboCount: 1, isPerfectClear: true })
    );
    expect(bd.base).toBe(100);
    expect(bd.comboBonus).toBe(0);
    expect(bd.perfectClearBonus).toBe(800);
    expect(bd.total).toBe(900);
  });

  // Case 8: Single at level 1, comboCount=3, honey-yakgwa — combo<4, no honey bonus
  // base=100, comboBonus=50*(3-1)=100
  // total = round((100+100)*1*1.0*1.0) = 200
  it("case 8 — single level 1, comboCount=3, honey-yakgwa: combo<4 so no honey bonus, total = 200", () => {
    const bd = computeScoreBreakdown(
      input({ linesCleared: 1, level: 1, comboCount: 3, activeCharacter: honey })
    );
    expect(bd.base).toBe(100);
    expect(bd.comboBonus).toBe(100);
    expect(bd.honeyYakgwaMultiplier).toBe(1.0);
    expect(bd.total).toBe(200);
  });

  // Case 9 (bonus): Zero lines cleared returns total=0 regardless of inputs
  it("case 9 — zero lines cleared: total = 0 regardless of other inputs", () => {
    const bd = computeScoreBreakdown(
      input({
        linesCleared: 0,
        level: 10,
        comboCount: 10,
        activeCharacter: honey,
        isB2B: true,
        isPerfectClear: true,
      })
    );
    expect(bd.base).toBe(0);
    expect(bd.comboBonus).toBe(0);
    expect(bd.perfectClearBonus).toBe(0);
    expect(bd.total).toBe(0);
  });

  // Case 10 (bonus): honeyYakgwaMultiplier — all 4 combinations
  describe("case 10 — honeyYakgwaMultiplier: all 4 combo/character combinations", () => {
    it("combo >= 4 AND honey-yakgwa → multiplier 1.5", () => {
      const bd = computeScoreBreakdown(
        input({ linesCleared: 1, comboCount: 4, activeCharacter: honey })
      );
      expect(bd.honeyYakgwaMultiplier).toBe(1.5);
    });

    it("combo >= 4 AND NOT honey-yakgwa → multiplier 1.0", () => {
      const bd = computeScoreBreakdown(
        input({ linesCleared: 1, comboCount: 4, activeCharacter: sesame })
      );
      expect(bd.honeyYakgwaMultiplier).toBe(1.0);
    });

    it("combo < 4 AND honey-yakgwa → multiplier 1.0", () => {
      const bd = computeScoreBreakdown(
        input({ linesCleared: 1, comboCount: 3, activeCharacter: honey })
      );
      expect(bd.honeyYakgwaMultiplier).toBe(1.0);
    });

    it("combo < 4 AND NOT honey-yakgwa → multiplier 1.0", () => {
      const bd = computeScoreBreakdown(
        input({ linesCleared: 1, comboCount: 3, activeCharacter: sesame })
      );
      expect(bd.honeyYakgwaMultiplier).toBe(1.0);
    });
  });
});

describe("computeScore", () => {
  it("returns the same total as computeScoreBreakdown", () => {
    const i = input({ linesCleared: 4, level: 3, comboCount: 4, activeCharacter: honey });
    expect(computeScore(i)).toBe(computeScoreBreakdown(i).total);
  });
});
