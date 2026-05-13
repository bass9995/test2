export type CharacterId =
  | "honey-yakgwa"
  | "sesame-yakgwa"
  | "jujube-yakgwa"
  | "pine-yakgwa"
  | "cinnamon-yakgwa"
  | "yuja-yakgwa"
  | "plain-yakgwa";

export interface ScoreInput {
  /** Number of lines cleared by this lock event (0..4). */
  linesCleared: 0 | 1 | 2 | 3 | 4;
  /** Current level (>= 1). Multiplies the base line score. */
  level: number;
  /**
   * Combo counter at the moment of this clear.
   * 1 = first clear of a chain, 2 = second consecutive clear, etc.
   * 0 if linesCleared === 0.
   */
  comboCount: number;
  /** Active character — drives the honey-yakgwa bonus when comboCount >= 4. */
  activeCharacter: CharacterId;
  /** True when this clear is the second-consecutive 4-line clear (B2B tetris). */
  isB2B: boolean;
  /** True when the board is empty after this clear. */
  isPerfectClear: boolean;
}

export interface ScoreBreakdown {
  /** Base line score (single=100, double=300, triple=500, tetris=800), pre-multipliers. */
  base: number;
  /** Combo extra: +50 * (comboCount - 1) when linesCleared >= 1 and comboCount >= 1, else 0. */
  comboBonus: number;
  /** Multiplier from level (>= 1). */
  levelMultiplier: number;
  /** Honey-yakgwa multiplier: 1.5 if comboCount >= 4 AND activeCharacter === "honey-yakgwa", else 1.0. */
  honeyYakgwaMultiplier: number;
  /** B2B multiplier: 1.5 when isB2B && linesCleared === 4, else 1.0. */
  b2bMultiplier: number;
  /** Perfect clear flat bonus (+800 if isPerfectClear and linesCleared >= 1, else 0). */
  perfectClearBonus: number;
  /** Final score: round((base + comboBonus) * levelMultiplier * honeyYakgwaMultiplier * b2bMultiplier) + perfectClearBonus. */
  total: number;
}

export const BASE_LINE_SCORE: Readonly<Record<0 | 1 | 2 | 3 | 4, number>> = {
  0: 0,
  1: 100,
  2: 300,
  3: 500,
  4: 800,
} as const;

/** Compute a structured breakdown so tests can verify each component. */
export function computeScoreBreakdown(input: ScoreInput): ScoreBreakdown {
  const { linesCleared, level, comboCount, activeCharacter, isB2B, isPerfectClear } = input;

  if (linesCleared === 0) {
    return {
      base: 0,
      comboBonus: 0,
      levelMultiplier: Math.max(1, level),
      honeyYakgwaMultiplier: 1.0,
      b2bMultiplier: 1.0,
      perfectClearBonus: 0,
      total: 0,
    };
  }

  const base = BASE_LINE_SCORE[linesCleared];
  const comboBonus = linesCleared >= 1 && comboCount >= 1 ? 50 * (comboCount - 1) : 0;
  const levelMultiplier = Math.max(1, level);
  const honeyYakgwaMultiplier =
    comboCount >= 4 && activeCharacter === "honey-yakgwa" ? 1.5 : 1.0;
  const b2bMultiplier = isB2B && linesCleared === 4 ? 1.5 : 1.0;
  const perfectClearBonus = isPerfectClear && linesCleared >= 1 ? 800 : 0;
  const total =
    Math.round(
      (base + comboBonus) * levelMultiplier * honeyYakgwaMultiplier * b2bMultiplier
    ) + perfectClearBonus;

  return {
    base,
    comboBonus,
    levelMultiplier,
    honeyYakgwaMultiplier,
    b2bMultiplier,
    perfectClearBonus,
    total,
  };
}

/** Convenience: returns just the total. */
export function computeScore(input: ScoreInput): number {
  return computeScoreBreakdown(input).total;
}
