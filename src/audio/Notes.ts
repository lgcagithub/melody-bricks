import { V_MAX } from '../config';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** 列索引(0-11) → 音名字符串 */
export function colToNote(col: number): string {
  if (col < 0 || col > 11) throw new RangeError(`col must be 0-11, got ${col}`);
  return NOTE_NAMES[col]!;
}

/** 球速 → 八度区间 (2-6), 等分线性 */
export function speedToOctave(speed: number, vMax: number = V_MAX): number {
  const ratio = Math.min(speed / vMax, 1.0);
  if (ratio < 0.2) return 2;
  if (ratio < 0.4) return 3;
  if (ratio < 0.6) return 4;
  if (ratio < 0.8) return 5;
  return 6;
}

/** 组合音符全名，如 "C4", "F#5", "A#3" */
export function makeNoteName(col: number, speed: number, vMax: number = V_MAX): string {
  const note = colToNote(col);
  const octave = speedToOctave(speed, vMax);
  return `${note}${octave}`;
}
