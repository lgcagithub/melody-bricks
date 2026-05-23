import { describe, it, expect } from 'vitest';
import { colToNote, speedToOctave, makeNoteName } from '../audio/Notes';
import { V_MAX } from '../config';

describe('colToNote', () => {
  it('列 0 返回 C', () => expect(colToNote(0)).toBe('C'));
  it('列 3 返回 D#', () => expect(colToNote(3)).toBe('D#'));
  it('列 6 返回 F#', () => expect(colToNote(6)).toBe('F#'));
  it('列 9 返回 A', () => expect(colToNote(9)).toBe('A'));
  it('列 11 返回 B', () => expect(colToNote(11)).toBe('B'));
  it('超出范围抛出错误', () => {
    expect(() => colToNote(-1)).toThrow();
    expect(() => colToNote(12)).toThrow();
  });
});

describe('speedToOctave', () => {
  const vMax = V_MAX;

  it('0% → oct2', () => expect(speedToOctave(0, vMax)).toBe(2));
  it('10% → oct2', () => expect(speedToOctave(vMax * 0.1, vMax)).toBe(2));
  it('19% → oct2', () => expect(speedToOctave(vMax * 0.19, vMax)).toBe(2));
  it('20% → oct3 (边界)', () => expect(speedToOctave(vMax * 0.2, vMax)).toBe(3));
  it('39% → oct3', () => expect(speedToOctave(vMax * 0.39, vMax)).toBe(3));
  it('40% → oct4', () => expect(speedToOctave(vMax * 0.4, vMax)).toBe(4));
  it('60% → oct5', () => expect(speedToOctave(vMax * 0.6, vMax)).toBe(5));
  it('80% → oct6', () => expect(speedToOctave(vMax * 0.8, vMax)).toBe(6));
  it('95% → oct6', () => expect(speedToOctave(vMax * 0.95, vMax)).toBe(6));
  it('100% → oct6', () => expect(speedToOctave(vMax, vMax)).toBe(6));
  it('超过 vMax 钳位到 oct6', () => expect(speedToOctave(vMax * 1.5, vMax)).toBe(6));
});

describe('makeNoteName', () => {
  it('列 0 速度 50% → C4', () => {
    expect(makeNoteName(0, V_MAX * 0.5, V_MAX)).toBe('C4');
  });
  it('列 6 速度 70% → F#5', () => {
    expect(makeNoteName(6, V_MAX * 0.7, V_MAX)).toBe('F#5');
  });
});
