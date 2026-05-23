import type { Brick } from '../types';
import { BRICK_COLS, BRICK_W, BRICK_H, BRICK_OFFSET_X, BRICK_OFFSET_Y, BRICK_ROWS_INITIAL } from '../config';

export interface LevelParams {
  rows: number;
  specialRatio: number;
  speedMultiplier: number;
}

export function getLevelParams(level: number): LevelParams {
  const tier = Math.floor((level - 1) / 2);
  return {
    rows: Math.min(BRICK_ROWS_INITIAL + tier, 6),
    specialRatio: Math.min(tier * 0.1, 0.3),
    speedMultiplier: Math.min(1.0 + tier * 0.2, 2.0),
  };
}

export function generateLevel(level: number): Brick[][] {
  const { rows, specialRatio } = getLevelParams(level);

  const bricks: Brick[][] = [];
  for (let row = 0; row < rows; row++) {
    const brickRow: Brick[] = [];
    for (let col = 0; col < BRICK_COLS; col++) {
      const x = col * (BRICK_W + 2) + BRICK_OFFSET_X;
      const y = row * (BRICK_H + 2) + BRICK_OFFSET_Y;
      brickRow.push({ col, row, x, y, w: BRICK_W, h: BRICK_H, hp: 1, alive: true });
    }
    bricks.push(brickRow);
  }

  for (let row = 1; row < rows; row++) {
    for (let col = 0; col < BRICK_COLS; col++) {
      const removeChance = 0.2 * (row / rows);
      if (Math.random() < removeChance) {
        bricks[row]![col]!.alive = false;
      }
    }
  }

  if (specialRatio > 0) {
    const allBricks = bricks.flat().filter(b => b.alive);
    const specialCount = Math.floor(allBricks.length * specialRatio);
    for (let i = 0; i < specialCount; i++) {
      const idx = i + Math.floor(Math.random() * (allBricks.length - i));
      [allBricks[i], allBricks[idx]] = [allBricks[idx]!, allBricks[i]!];
      allBricks[i]!.hp = 2;
    }
  }

  return bricks;
}
