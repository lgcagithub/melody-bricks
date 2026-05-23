import { BASE_SCORE, COMBO_BONUS, COMBO_TIMEOUT_MS } from '../config';

export function calculateScore(combo: number): number {
  return BASE_SCORE + combo * COMBO_BONUS;
}

export function shouldResetCombo(lastHitTime: number, now: number): boolean {
  if (lastHitTime === 0) return false;
  return (now - lastHitTime) > COMBO_TIMEOUT_MS;
}
