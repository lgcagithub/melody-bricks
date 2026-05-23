import type { Ball, Brick, Paddle, CollisionEvent } from '../types';
import { BALL_RADIUS, PADDLE_SPEED_TRANSFER, PADDLE_STILL_THRESHOLD } from '../config';

// AABB collision: boxes (ax,ay,aw,ah) vs (bx,by,bw,bh)
export function aabbIntersect(
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// Get collision face between ball and rectangle (minimum penetration axis)
export function getCollisionFace(
  ball: Ball,
  rect: { x: number; y: number; w: number; h: number },
  radius: number,
): 'top' | 'bottom' | 'left' | 'right' {
  const bcx = ball.x;
  const bcy = ball.y;
  const rcx = rect.x + rect.w / 2;
  const rcy = rect.y + rect.h / 2;

  const overlapX = radius + rect.w / 2 - Math.abs(bcx - rcx);
  const overlapY = radius + rect.h / 2 - Math.abs(bcy - rcy);

  if (overlapX < overlapY) {
    return bcx < rcx ? 'left' : 'right';
  } else {
    return bcy < rcy ? 'top' : 'bottom';
  }
}

// Ball-brick collision detection
export function checkBrickCollision(ball: Ball, brick: Brick): CollisionEvent | null {
  if (!brick.alive) return null;

  const ballBox = { x: ball.x - ball.radius, y: ball.y - ball.radius, w: ball.radius * 2, h: ball.radius * 2 };
  const brickBox = { x: brick.x, y: brick.y, w: brick.w, h: brick.h };

  if (!aabbIntersect(ballBox.x, ballBox.y, ballBox.w, ballBox.h, brickBox.x, brickBox.y, brickBox.w, brickBox.h)) {
    return null;
  }

  const face = getCollisionFace(ball, brickBox, ball.radius);
  const destroyed = brick.hp <= 1;

  return {
    type: 'brick',
    point: { x: ball.x, y: ball.y },
    ballSpeed: Math.sqrt(ball.vx ** 2 + ball.vy ** 2),
    brick: {
      col: brick.col,
      row: brick.row,
      color: '',
      destroyed,
    },
  };
}

// Ball-paddle collision
export function checkPaddleCollision(ball: Ball, paddle: Paddle): CollisionEvent | null {
  if (ball.vy <= 0) return null;

  const ballBox = { x: ball.x - ball.radius, y: ball.y - ball.radius, w: ball.radius * 2, h: ball.radius * 2 };

  if (!aabbIntersect(ballBox.x, ballBox.y, ballBox.w, ballBox.h,
    paddle.x - paddle.width / 2, paddle.y - paddle.height / 2, paddle.width, paddle.height)) {
    return null;
  }

  const totalDisplacement = paddle.history.reduce((a, b) => a + Math.abs(b), 0);
  const isMoving = totalDisplacement >= PADDLE_STILL_THRESHOLD;

  return {
    type: 'paddle',
    point: { x: ball.x, y: ball.y },
    ballSpeed: Math.sqrt(ball.vx ** 2 + ball.vy ** 2),
    paddle: { vx: paddle.vx, isMoving },
  };
}

// Ball-wall collision
export function checkWallCollision(ball: Ball, worldW: number, worldH: number): CollisionEvent | null {
  if (ball.x - ball.radius <= 0 || ball.x + ball.radius >= worldW) {
    return {
      type: 'wall',
      point: { x: ball.x, y: ball.y },
      ballSpeed: Math.sqrt(ball.vx ** 2 + ball.vy ** 2),
    };
  }
  if (ball.y - ball.radius <= 0) {
    return {
      type: 'wall',
      point: { x: ball.x, y: ball.y },
      ballSpeed: Math.sqrt(ball.vx ** 2 + ball.vy ** 2),
    };
  }
  return null;
}

// Reflect velocity based on collision face
export function reflectVelocity(vx: number, vy: number, face: 'top' | 'bottom' | 'left' | 'right'): [number, number] {
  if (face === 'top' || face === 'bottom') return [vx, -vy];
  return [-vx, vy];
}

// Paddle reflection: flip vy + add paddle velocity to vx
export function paddleReflect(ballVx: number, ballVy: number, paddleVx: number): [number, number] {
  return [
    ballVx + paddleVx * PADDLE_SPEED_TRANSFER,
    -ballVy,
  ];
}

// Count alive bricks
export function countAliveBricks(bricks: Brick[][]): number {
  let count = 0;
  for (const row of bricks) {
    for (const brick of row) {
      if (brick.alive) count++;
    }
  }
  return count;
}
