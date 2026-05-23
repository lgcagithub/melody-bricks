import { describe, it, expect } from 'vitest';
import { calculateScore, shouldResetCombo } from '../game/Scoring';
import { BASE_SCORE, COMBO_BONUS, COMBO_TIMEOUT_MS } from '../config';

describe('calculateScore', () => {
  it('combo=0 → 基础分 100', () => expect(calculateScore(0)).toBe(BASE_SCORE));
  it('combo=1 → 150', () => expect(calculateScore(1)).toBe(BASE_SCORE + COMBO_BONUS));
  it('combo=5 → 350', () => expect(calculateScore(5)).toBe(BASE_SCORE + 5 * COMBO_BONUS));
});

describe('shouldResetCombo', () => {
  it('间隔小于 1s 不重置', () => {
    const now = performance.now();
    expect(shouldResetCombo(now - COMBO_TIMEOUT_MS + 100, now)).toBe(false);
  });
  it('间隔超过 1s 重置', () => {
    const now = performance.now();
    expect(shouldResetCombo(now - COMBO_TIMEOUT_MS - 100, now)).toBe(true);
  });
  it('lastHitTime=0 (首次击中) 不重置', () => {
    expect(shouldResetCombo(0, performance.now())).toBe(false);
  });
});
