import { describe, it, expect } from 'vitest';
import { generateLevel, getLevelParams } from '../level/LevelGenerator';
import { BRICK_COLS } from '../config';

describe('generateLevel', () => {
  it('第一关生成 3 行, 全普通砖, 每列至少 1 砖', () => {
    const bricks = generateLevel(1);
    expect(bricks.length).toBe(3);
    for (let col = 0; col < BRICK_COLS; col++) {
      const count = bricks.flat().filter(b => b.col === col && b.alive).length;
      expect(count).toBeGreaterThanOrEqual(1);
    }
    for (const row of bricks) {
      for (const brick of row) {
        expect(brick.hp).toBe(1);
      }
    }
  });

  it('第 4 关生成 4 行', () => {
    const bricks = generateLevel(4);
    expect(bricks.length).toBe(4);
  });

  it('每列至少一个砖块 (第 10 关)', () => {
    const bricks = generateLevel(10);
    for (let col = 0; col < BRICK_COLS; col++) {
      const count = bricks.flat().filter(b => b.col === col && b.alive).length;
      expect(count).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('getLevelParams', () => {
  it('第 1 关: 3 行, 0% 特殊, 1.0 倍速', () => {
    const p = getLevelParams(1);
    expect(p.rows).toBe(3);
    expect(p.specialRatio).toBe(0);
    expect(p.speedMultiplier).toBe(1.0);
  });
  it('第 4 关: 4 行, 0.1 特殊, 1.2 倍速', () => {
    const p = getLevelParams(4);
    expect(p.rows).toBe(4);
    expect(p.specialRatio).toBe(0.1);
    expect(p.speedMultiplier).toBe(1.2);
  });
  it('第 13 关达到上限', () => {
    const p = getLevelParams(13);
    expect(p.rows).toBe(6);
    expect(p.specialRatio).toBe(0.3);
    expect(p.speedMultiplier).toBe(2.0);
  });
});
