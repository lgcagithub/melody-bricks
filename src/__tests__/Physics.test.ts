import { describe, it, expect } from 'vitest';
import {
  aabbIntersect,
  getCollisionFace,
  checkBrickCollision,
  checkPaddleCollision,
  checkWallCollision,
  reflectVelocity,
} from '../game/Physics';
import { WORLD_W, WORLD_H, BALL_RADIUS, BRICK_W, BRICK_H } from '../config';
import type { Ball, Paddle, Brick } from '../types';

function makeBall(x: number, y: number, vx: number, vy: number): Ball {
  return { x, y, vx, vy, radius: BALL_RADIUS };
}

function makeBrick(col: number, row: number, x: number, y: number): Brick {
  return { col, row, x, y, w: BRICK_W, h: BRICK_H, hp: 1, alive: true };
}

function makePaddle(x: number): Paddle {
  return { x, y: WORLD_H - 60, width: 200, height: 14, vx: 0, history: [] };
}

describe('aabbIntersect', () => {
  it('完全重叠返回 true', () => {
    expect(aabbIntersect(0, 0, 20, 20, 10, 10, 20, 20)).toBe(true);
  });

  it('水平分开返回 false', () => {
    expect(aabbIntersect(0, 0, 10, 10, 20, 0, 10, 10)).toBe(false);
  });

  it('垂直分开返回 false', () => {
    expect(aabbIntersect(0, 0, 10, 10, 0, 20, 10, 10)).toBe(false);
  });
});

describe('getCollisionFace', () => {
  it('球从上方击中砖块返回 top', () => {
    const face = getCollisionFace(
      makeBall(100, 80, 0, 200),
      { x: 90, y: 90, w: BRICK_W, h: BRICK_H },
      BALL_RADIUS
    );
    expect(face).toBe('top');
  });

  it('球从下方击中砖块返回 bottom', () => {
    const face = getCollisionFace(
      makeBall(100, 130, 0, -200),
      { x: 90, y: 90, w: BRICK_W, h: BRICK_H },
      BALL_RADIUS
    );
    expect(face).toBe('bottom');
  });

  it('球从左侧击中砖块返回 left', () => {
    const face = getCollisionFace(
      makeBall(80, 100, 200, 0),
      { x: 90, y: 90, w: BRICK_W, h: BRICK_H },
      BALL_RADIUS
    );
    expect(face).toBe('left');
  });
});

describe('checkPaddleCollision', () => {
  it('球垂直落在滑板上检测到碰撞', () => {
    const ball = makeBall(400, WORLD_H - 65, 30, 200);
    const paddle = makePaddle(400);
    const result = checkPaddleCollision(ball, paddle);
    expect(result).not.toBeNull();
    expect(result!.type).toBe('paddle');
  });

  it('球在滑板上方但 X 不重叠返回 null', () => {
    const ball = makeBall(50, WORLD_H - 65, 30, 200);
    const paddle = makePaddle(400);
    expect(checkPaddleCollision(ball, paddle)).toBeNull();
  });

  it('静止滑板 isMoving=false', () => {
    const ball = makeBall(400, WORLD_H - 65, 30, 200);
    const paddle = makePaddle(400);
    paddle.vx = 0;
    const result = checkPaddleCollision(ball, paddle);
    expect(result!.paddle!.isMoving).toBe(false);
  });
});

describe('checkWallCollision', () => {
  it('球碰到上墙', () => {
    const event = checkWallCollision(makeBall(400, BALL_RADIUS - 1, 100, -200), WORLD_W, WORLD_H);
    expect(event).not.toBeNull();
    expect(event!.type).toBe('wall');
  });

  it('球碰到左墙', () => {
    const event = checkWallCollision(makeBall(BALL_RADIUS - 1, 400, -200, 100), WORLD_W, WORLD_H);
    expect(event).not.toBeNull();
  });

  it('球在中间不碰撞', () => {
    const event = checkWallCollision(makeBall(400, 400, 100, 100), WORLD_W, WORLD_H);
    expect(event).toBeNull();
  });
});

describe('reflectVelocity', () => {
  it('水平碰撞翻转 vx', () => {
    const [vx, vy] = reflectVelocity(100, 50, 'left');
    expect(vx).toBe(-100);
    expect(vy).toBe(50);
  });

  it('垂直碰撞翻转 vy', () => {
    const [vx, vy] = reflectVelocity(100, 50, 'top');
    expect(vx).toBe(100);
    expect(vy).toBe(-50);
  });
});
