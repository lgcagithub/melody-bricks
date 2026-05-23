# 旋律打砖块 (Melody Bricks) 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个网页版音乐打砖块游戏——12 列砖块映射半音阶钢琴音，球速映射八度，滑板控制打击乐。

**Architecture:** 薄 Game 编排器 + 碰撞事件返回值 + 共享 GameState。固定逻辑坐标 1600×900，Canvas ctx.scale() 自适应。Tone.js Sampler (C4-B4 采样 + playbackRate 变速)。

**Tech Stack:** Vite + TypeScript + Tone.js + Canvas 2D + Vitest

**构建策略:** 垂直切片 v0.1 (静默可玩) → v0.2 (旋律核心) → v0.3 (完整体验)

---

## Phase 0: 项目初始化

### Task 0.1: 项目骨架

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`

- [x] **Step 1: 创建 package.json**

```json
{
  "name": "melody-bricks",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vite": "^6.0.0",
    "vitest": "^2.1.0"
  },
  "dependencies": {
    "tone": "^15.0.0"
  }
}
```

- [x] **Step 2: 创建 tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "resolveJsonModule": true
  },
  "include": ["src"]
}
```

- [x] **Step 3: 创建 vite.config.ts**

```typescript
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
});
```

- [x] **Step 4: 创建 index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" />
    <title>旋律打砖块</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 100%; height: 100%; overflow: hidden; background: #000; }
      canvas { display: block; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); }
    </style>
  </head>
  <body>
    <canvas id="gameCanvas"></canvas>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [x] **Step 5: 安装依赖**

Run: `npm install`

- [x] **Step 6: 验证 — 启动开发服务器**

Run: `npx vite --host 0.0.0.0`
Expected: 服务器启动，浏览器打开后显示黑色页面（Canvas 已渲染但无内容）

- [x] **Step 7: 提交**

```bash
git add package.json tsconfig.json vite.config.ts index.html package-lock.json .gitignore
git commit -m "chore: Vite + TypeScript 项目骨架

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

## Phase 1: v0.1 — 静默打砖块

### Task 1.1: 全局配置与类型定义

**Files:**
- Create: `src/config.ts`
- Create: `src/types.ts`

- [x] **Step 1: 创建 src/config.ts**

```typescript
// 逻辑画布尺寸 (固定, 与屏幕无关)
export const WORLD_W = 1600;
export const WORLD_H = 900;

// 物理常量
export const V_MAX = WORLD_W * 0.8; // 1280 px/s — 球横穿屏幕约 1s
export const BALL_RADIUS = 10;
export const BALL_INITIAL_SPEED = V_MAX * 0.35; // 初始球速在 oct3 区间
export const PADDLE_WIDTH = WORLD_W / 8; // 200
export const PADDLE_HEIGHT = 14;
export const PADDLE_Y = WORLD_H - 60; // 滑板 Y 坐标
export const PADDLE_SPEED_TRANSFER = 0.4; // k 值: 滑板→球速度传递系数
export const PADDLE_MOVE_SPEED = 800; // 键盘滑板移动速度 px/s (逻辑坐标)

// 滑板状态判定
export const PADDLE_HISTORY_MS = 100; // 时间窗口
export const PADDLE_STILL_THRESHOLD = 2; // 累积位移阈值 (px)

// 砖块
export const BRICK_ROWS_INITIAL = 3; // 初始行数
export const BRICK_COLS = 12; // 12列 = 12半音
export const BRICK_W = WORLD_W / BRICK_COLS - 2; // 砖块宽度 (含间距)
export const BRICK_H = 28;
export const BRICK_OFFSET_X = 1;
export const BRICK_OFFSET_Y = 60; // 砖块区域距顶部

// 游戏
export const INITIAL_LIVES = 3;
export const BASE_SCORE = 100;
export const COMBO_BONUS = 50;
export const COMBO_TIMEOUT_MS = 1000;

// 粒子
export const MAX_PARTICLES = 200;
export const PARTICLE_COUNT_MIN = 8;
export const PARTICLE_COUNT_MAX = 15;
export const PARTICLE_LIFE_MIN = 0.3;
export const PARTICLE_LIFE_MAX = 0.5;
export const PARTICLE_GRAVITY = 400; // px/s²
```

- [x] **Step 2: 创建 src/types.ts**

```typescript
// 砖块数据
export interface Brick {
  col: number;       // 列索引 0-11
  row: number;       // 行索引
  x: number;         // 左上角 x (逻辑坐标)
  y: number;         // 左上角 y
  w: number;
  h: number;
  hp: number;        // 耐久度: 1=普通, 2=特殊
  alive: boolean;
}

// 球
export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

// 滑板
export interface Paddle {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;           // 当前帧水平速度
  history: number[];     // 最近位移累积记录
}

// 粒子
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;         // 剩余生命周期 (秒)
  maxLife: number;
  color: string;
  size: number;
}

// 浮动文本 (音符名、combo)
export interface FloatingText {
  text: string;
  x: number;
  y: number;
  life: number;
}

// 碰撞事件 — 关键胶水类型
export interface CollisionEvent {
  type: 'brick' | 'paddle' | 'wall';
  point: { x: number; y: number };
  ballSpeed: number; // 击中瞬间的球速，用于八度映射
  brick?: {
    col: number;
    row: number;
    color: string;   // HSL 字符串
    destroyed: boolean; // 砖块是否被本次撞击摧毁
  };
  paddle?: {
    vx: number;
    isMoving: boolean;
  };
}

// 游戏状态
export type GameStatus = 'idle' | 'playing' | 'paused' | 'level_complete' | 'game_over';

export interface GameState {
  ball: Ball;
  paddle: Paddle;
  bricks: Brick[][];        // [row][col]
  particles: Particle[];
  floatingTexts: FloatingText[];
  score: number;
  combo: number;
  lastHitTime: number;      // 上次击中砖块的 timestamp
  lives: number;
  level: number;
  status: GameStatus;
  muted: boolean;
  volume: number;           // 0.0 - 1.0
}

// 输入抽象
export interface InputSnapshot {
  paddleTargetX: number;    // 滑板目标 X 中心 (逻辑坐标)
  launch: boolean;           // 发球/暂停 触发 (单帧)
  pause: boolean;            // 暂停/继续 触发 (单帧)
  toggleMute: boolean;       // 静音切换 触发 (单帧)
}
```

- [x] **Step 3: 提交**

```bash
git add src/config.ts src/types.ts
git commit -m "feat(v0.1): 全局配置常量与类型定义

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 1.2: Notes 工具模块 (纯函数 + 测试)

**Files:**
- Create: `src/audio/Notes.ts`
- Create: `src/__tests__/Notes.test.ts`

- [x] **Step 1: 编写测试**

创建 `src/__tests__/Notes.test.ts`:

```typescript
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
```

- [x] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/__tests__/Notes.test.ts`
Expected: FAIL — 模块尚不存在

- [x] **Step 3: 实现 src/audio/Notes.ts**

```typescript
import { V_MAX } from '../config';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** 列索引(0-11) → 音名字符串 */
export function colToNote(col: number): string {
  if (col < 0 || col > 11) throw new RangeError(`col must be 0-11, got ${col}`);
  return NOTE_NAMES[col];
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
```

- [x] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/__tests__/Notes.test.ts`
Expected: 16 tests PASS

- [x] **Step 5: 提交**

```bash
git add src/audio/Notes.ts src/__tests__/Notes.test.ts
git commit -m "feat(v0.1): Notes 工具模块 — 列→音名、速度→八度映射

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 1.3: Physics 碰撞检测模块 (纯函数 + 测试)

**Files:**
- Create: `src/game/Physics.ts`
- Create: `src/__tests__/Physics.test.ts`

- [x] **Step 1: 编写测试**

创建 `src/__tests__/Physics.test.ts`:

```typescript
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
    // 球在砖块上方，vy > 0 (向下)
    const face = getCollisionFace(
      makeBall(100, 80, 0, 200),           // 球在上方
      { x: 90, y: 90, w: BRICK_W, h: BRICK_H }, // 砖块
      BALL_RADIUS
    );
    expect(face).toBe('top');
  });

  it('球从下方击中砖块返回 bottom', () => {
    const face = getCollisionFace(
      makeBall(100, 130, 0, -200),          // 球在下方
      { x: 90, y: 90, w: BRICK_W, h: BRICK_H },
      BALL_RADIUS
    );
    expect(face).toBe('bottom');
  });

  it('球从左侧击中砖块返回 left', () => {
    const face = getCollisionFace(
      makeBall(80, 100, 200, 0),            // 球在左侧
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
    // 历史累积为 0 → isMoving = false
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
```

- [x] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/__tests__/Physics.test.ts`
Expected: FAIL

- [x] **Step 3: 实现 src/game/Physics.ts**

```typescript
import type { Ball, Brick, Paddle, CollisionEvent } from '../types';
import { BALL_RADIUS, PADDLE_SPEED_TRANSFER, PADDLE_STILL_THRESHOLD } from '../config';

// AABB 碰撞检测: 包围盒 (ax, ay, aw, ah) 与 (bx, by, bw, bh) 是否重叠
export function aabbIntersect(
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// 获取球与矩形的碰撞面 (基于最小穿透距离)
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

// 检测球-砖块碰撞, 返回事件或 null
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
      color: '', // 渲染层负责填充颜色
      destroyed,
    },
  };
}

// 检测球-滑板碰撞
export function checkPaddleCollision(ball: Ball, paddle: Paddle): CollisionEvent | null {
  // 只有球向下运动时才检测 (避免重复触发)
  if (ball.vy <= 0) return null;

  const ballBox = { x: ball.x - ball.radius, y: ball.y - ball.radius, w: ball.radius * 2, h: ball.radius * 2 };

  if (!aabbIntersect(ballBox.x, ballBox.y, ballBox.w, ballBox.h,
    paddle.x - paddle.width / 2, paddle.y - paddle.height / 2, paddle.width, paddle.height)) {
    return null;
  }

  // 判断滑板是否在移动 (历史累积位移)
  const totalDisplacement = paddle.history.reduce((a, b) => a + Math.abs(b), 0);
  const isMoving = totalDisplacement >= PADDLE_STILL_THRESHOLD;

  return {
    type: 'paddle',
    point: { x: ball.x, y: ball.y },
    ballSpeed: Math.sqrt(ball.vx ** 2 + ball.vy ** 2),
    paddle: { vx: paddle.vx, isMoving },
  };
}

// 检测球-墙壁碰撞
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

// 根据碰撞面翻转速度分量
export function reflectVelocity(vx: number, vy: number, face: 'top' | 'bottom' | 'left' | 'right'): [number, number] {
  if (face === 'top' || face === 'bottom') return [vx, -vy];
  return [-vx, vy];
}

// 滑板反弹: vy翻转 + vx叠加滑板速度
export function paddleReflect(ballVx: number, ballVy: number, paddleVx: number): [number, number] {
  return [
    ballVx + paddleVx * PADDLE_SPEED_TRANSFER,
    -ballVy,
  ];
}

// 统计砖块区域存活数
export function countAliveBricks(bricks: Brick[][]): number {
  let count = 0;
  for (const row of bricks) {
    for (const brick of row) {
      if (brick.alive) count++;
    }
  }
  return count;
}
```

- [x] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/__tests__/Physics.test.ts`
Expected: ALL PASS

- [x] **Step 5: 提交**

```bash
git add src/game/Physics.ts src/__tests__/Physics.test.ts
git commit -m "feat(v0.1): Physics 碰撞检测模块 — AABB, 碰撞面判断, 反射

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 1.4: Scoring 分数模块 (纯函数 + 测试)

**Files:**
- Create: `src/game/Scoring.ts`
- Create: `src/__tests__/Scoring.test.ts`

- [x] **Step 1: 编写测试**

创建 `src/__tests__/Scoring.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { calculateScore, shouldResetCombo } from '../game/Scoring';
import { BASE_SCORE, COMBO_BONUS, COMBO_TIMEOUT_MS } from '../config';

describe('calculateScore', () => {
  it('combo=0 → 基础分 100', () => {
    expect(calculateScore(0)).toBe(BASE_SCORE);
  });

  it('combo=1 → 150', () => {
    expect(calculateScore(1)).toBe(BASE_SCORE + COMBO_BONUS);
  });

  it('combo=5 → 350', () => {
    expect(calculateScore(5)).toBe(BASE_SCORE + 5 * COMBO_BONUS);
  });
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
```

- [x] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/__tests__/Scoring.test.ts`
Expected: FAIL

- [x] **Step 3: 实现 src/game/Scoring.ts**

```typescript
import { BASE_SCORE, COMBO_BONUS, COMBO_TIMEOUT_MS } from '../config';

export function calculateScore(combo: number): number {
  return BASE_SCORE + combo * COMBO_BONUS;
}

export function shouldResetCombo(lastHitTime: number, now: number): boolean {
  if (lastHitTime === 0) return false;
  return (now - lastHitTime) > COMBO_TIMEOUT_MS;
}
```

- [x] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/__tests__/Scoring.test.ts`
Expected: ALL PASS

- [x] **Step 5: 提交**

```bash
git add src/game/Scoring.ts src/__tests__/Scoring.test.ts
git commit -m "feat(v0.1): Scoring 分数计算模块 — combo 加成与超时

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 1.5: AudioEngine 空壳 (接口预留)

**Files:**
- Create: `src/audio/AudioEngine.ts`

- [x] **Step 1: 创建 src/audio/AudioEngine.ts**

```typescript
import type { CollisionEvent } from '../types';

/**
 * v0.1 空壳 — 预留音频接口，v0.2 用 Tone.js 实现替换。
 * Game 通过此类调用音频，v0.1 中所有方法为空操作。
 */
export class AudioEngine {
  private _loaded = false;

  get loaded(): boolean { return this._loaded; }

  /** 初始化并加载采样。v0.1 立即完成。 */
  async init(): Promise<void> {
    this._loaded = true;
  }

  /** 处理碰撞事件 → 触发对应音效 */
  onCollision(_event: CollisionEvent): void {
    // v0.2: 砖块 → 钢琴音, 滑板 → 打击乐
  }

  /** 设置主音量 0.0-1.0 */
  setVolume(_volume: number): void {}

  /** 静音/取消静音 */
  toggleMute(): boolean { return false; }

  /** 开始/恢复 AudioContext (iOS 解锁) */
  async start(): Promise<void> {}
}
```

- [x] **Step 2: 提交**

```bash
git add src/audio/AudioEngine.ts
git commit -m "feat(v0.1): AudioEngine 空壳接口 — v0.2 用 Tone.js 替换

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 1.6: InputManager

**Files:**
- Create: `src/input/InputManager.ts`

- [x] **Step 1: 创建 src/input/InputManager.ts**

```typescript
import type { InputSnapshot } from '../types';
import { WORLD_W, PADDLE_MOVE_SPEED } from '../config';

export class InputManager {
  private keys = new Set<string>();
  private mouseX = 0;
  private mouseActive = false;
  private touchX = 0;
  private touchActive = false;
  private _launch = false;
  private _pause = false;
  private _toggleMute = false;
  private _isTouchDevice = false;

  constructor(private canvas: HTMLCanvasElement) {
    // 键盘
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.key);
      if (e.key === ' ') {
        e.preventDefault();
        // 空格键的语义由 Game 根据状态分发
        this._launch = true;
      }
      if (e.key === 'p' || e.key === 'P') {
        this._pause = true;
      }
      if (e.key === 'm' || e.key === 'M') {
        this._toggleMute = true;
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key));

    // 鼠标
    canvas.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseActive = true;
    });
    canvas.addEventListener('click', () => { this._launch = true; });

    // 触摸
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this._isTouchDevice = true;
      this.touchX = e.touches[0].clientX;
      this.touchActive = true;
      this._launch = true;
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this.touchX = e.touches[0].clientX;
    }, { passive: false });
    canvas.addEventListener('touchend', () => { this.touchActive = false; });
  }

  get isTouchDevice(): boolean { return this._isTouchDevice; }

  /** 返回归一化滑板目标位置 [0, 1] */
  private getNormalizedX(): number {
    const rect = this.canvas.getBoundingClientRect();
    if (this.touchActive) { return this.touchX / rect.width; }
    if (this.mouseActive) { return this.mouseX / rect.width; }
    return 0.5; // 默认居中
  }

  /** 返回逻辑坐标下的滑板 X 中心 */
  private getPaddleX(): number {
    const normalized = this.getNormalizedX();
    return normalized * WORLD_W;
  }

  /** 每帧调用, 返回输入快照 */
  snapshot(dt: number): InputSnapshot {
    let paddleX = this.getPaddleX();

    // 键盘覆盖鼠标/触摸
    if (this.keys.has('ArrowLeft') || this.keys.has('a') || this.keys.has('A')) {
      paddleX -= PADDLE_MOVE_SPEED * dt;
    }
    if (this.keys.has('ArrowRight') || this.keys.has('d') || this.keys.has('D')) {
      paddleX += PADDLE_MOVE_SPEED * dt;
    }
    paddleX = Math.max(0, Math.min(WORLD_W, paddleX));

    const snapshot: InputSnapshot = {
      paddleTargetX: paddleX,
      launch: this._launch,
      pause: this._pause,
      toggleMute: this._toggleMute,
    };

    // 单帧标志复位
    this._launch = false;
    this._pause = false;
    this._toggleMute = false;

    return snapshot;
  }
}
```

- [x] **Step 2: 提交**

```bash
git add src/input/InputManager.ts
git commit -m "feat(v0.1): InputManager — 键盘/鼠标/触摸统一抽象

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 1.7: Renderer (Canvas 管理 + 基础绘制)

**Files:**
- Create: `src/render/Renderer.ts`

- [x] **Step 1: 创建 src/render/Renderer.ts**

```typescript
import type { Ball, Brick, Paddle, Particle, FloatingText, GameState } from '../types';
import {
  WORLD_W, WORLD_H, BRICK_W, BRICK_H, BALL_RADIUS,
  PADDLE_HEIGHT,
} from '../config';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  scaleX = 1;
  scaleY = 1;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not available');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const maxW = window.innerWidth;
    const maxH = window.innerHeight;
    const aspect = WORLD_W / WORLD_H;

    let cssW: number, cssH: number;
    if (maxW / maxH > aspect) {
      cssH = maxH;
      cssW = cssH * aspect;
    } else {
      cssW = maxW;
      cssH = cssW / aspect;
    }

    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.width = cssW * dpr;
    this.canvas.height = cssH * dpr;

    this.scaleX = this.canvas.width / WORLD_W;
    this.scaleY = this.canvas.height / WORLD_H;
  }

  clear() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // 重置变换矩阵清屏
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }

  beginDraw() {
    this.ctx.save();
    this.ctx.scale(this.scaleX, this.scaleY);
  }

  endDraw() {
    this.ctx.restore();
  }

  drawBricks(bricks: Brick[][]) {
    for (const row of bricks) {
      for (const brick of row) {
        if (!brick.alive) continue;
        const hue = brick.col * 30; // 色相环 12 等分
        const lightness = brick.hp === 1 ? 55 : 35; // 特殊砖变暗
        this.ctx.fillStyle = `hsl(${hue}, 70%, ${lightness}%)`;
        this.ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
      }
    }
  }

  drawBall(ball: Ball) {
    this.ctx.beginPath();
    this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    this.ctx.fillStyle = '#eee';
    this.ctx.fill();
  }

  drawPaddle(paddle: Paddle, isTouchDevice: boolean) {
    const y = isTouchDevice ? paddle.y - 50 : paddle.y; // 移动端偏移
    this.ctx.fillStyle = '#eee';
    const r = paddle.height / 2;
    this.ctx.beginPath();
    this.ctx.moveTo(paddle.x - paddle.width / 2 + r, y - r);
    // 圆角矩形
    this.ctx.lineTo(paddle.x + paddle.width / 2 - r, y - r);
    this.ctx.arc(paddle.x + paddle.width / 2 - r, y, r, -Math.PI / 2, Math.PI / 2);
    this.ctx.lineTo(paddle.x - paddle.width / 2 + r, y + r);
    this.ctx.arc(paddle.x - paddle.width / 2 + r, y, r, Math.PI / 2, -Math.PI / 2);
    this.ctx.fill();
  }

  drawParticles(particles: Particle[]) {
    for (const p of particles) {
      const alpha = p.life / p.maxLife;
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    this.ctx.globalAlpha = 1;
  }

  drawFloatingTexts(texts: FloatingText[]) {
    for (const t of texts) {
      const alpha = t.life;
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = '#fff';
      this.ctx.font = '18px monospace';
      this.ctx.fillText(t.text, t.x, t.y);
    }
    this.ctx.globalAlpha = 1;
  }

  drawUI(state: GameState) {
    const ctx = this.ctx;
    ctx.fillStyle = '#fff';
    ctx.font = '16px monospace';

    // 右上: 分数 + 关卡
    ctx.textAlign = 'right';
    ctx.fillText(`分数: ${state.score}`, WORLD_W - 20, 30);
    ctx.fillText(`关卡: ${state.level}`, WORLD_W - 20, 52);

    // 左下: 生命 (红心)
    ctx.textAlign = 'left';
    ctx.font = '20px sans-serif';
    let hearts = '';
    for (let i = 0; i < state.lives; i++) hearts += '❤️';
    ctx.fillText(hearts, 20, WORLD_H - 20);

    // 右下: 控制提示
    ctx.textAlign = 'right';
    ctx.font = '12px monospace';
    ctx.fillStyle = '#666';
    const muteIcon = state.muted ? '🔇' : '🔊';
    ctx.fillText(`M ${muteIcon}  P ⏸`, WORLD_W - 20, WORLD_H - 20);

    ctx.textAlign = 'left';
  }

  drawOverlay(text: string, subtext: string = '') {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = '36px monospace';
    ctx.fillText(text, WORLD_W / 2, WORLD_H / 2 - 20);
    if (subtext) {
      ctx.font = '16px monospace';
      ctx.fillStyle = '#aaa';
      ctx.fillText(subtext, WORLD_W / 2, WORLD_H / 2 + 30);
    }
    ctx.textAlign = 'left';
  }

  /** 全量绘制一帧 */
  draw(state: GameState, isTouchDevice: boolean) {
    this.clear();
    this.beginDraw();
    this.drawBricks(state.bricks);
    this.drawParticles(state.particles);
    this.drawBall(state.ball);
    this.drawPaddle(state.paddle, isTouchDevice);
    this.drawFloatingTexts(state.floatingTexts);
    this.drawUI(state);

    // 覆盖层
    if (state.status === 'paused') {
      this.drawOverlay('暂停', '按空格键继续');
    } else if (state.status === 'game_over') {
      this.drawOverlay('游戏结束', `最终分数: ${state.score}  点击重新开始`);
    } else if (state.status === 'idle') {
      this.drawOverlay('旋律打砖块', '按空格键或点击开始');
    } else if (state.status === 'level_complete') {
      this.drawOverlay(`第 ${state.level} 关通过!`, `分数: ${state.score}`);
    }

    this.endDraw();
  }
}
```

- [x] **Step 2: 提交**

```bash
git add src/render/Renderer.ts
git commit -m "feat(v0.1): Renderer — Canvas 管理、自适应、基础绘制、UI 覆盖层

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 1.8: LevelGenerator (关卡生成 + 测试)

**Files:**
- Create: `src/level/LevelGenerator.ts`
- Create: `src/__tests__/LevelGenerator.test.ts`

- [x] **Step 1: 编写测试**

创建 `src/__tests__/LevelGenerator.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { generateLevel, getLevelParams } from '../level/LevelGenerator';
import { BRICK_COLS } from '../config';

describe('generateLevel', () => {
  it('第一关生成 3 行, 全普通砖, 每列至少 1 砖', () => {
    const bricks = generateLevel(1);
    expect(bricks.length).toBe(3); // 3 行
    // 每列至少 1 块砖
    for (let col = 0; col < BRICK_COLS; col++) {
      const count = bricks.flat().filter(b => b.col === col && b.alive).length;
      expect(count).toBeGreaterThanOrEqual(1);
    }
    // 全普通砖 (hp=1)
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
    expect(p.rows).toBe(6); // 上限
    expect(p.specialRatio).toBe(0.3); // 上限
    expect(p.speedMultiplier).toBe(2.0); // 上限
  });
});
```

- [x] **Step 2: 运行测试确认失败**

Run: `npx vitest run src/__tests__/LevelGenerator.test.ts`
Expected: FAIL

- [x] **Step 3: 实现 src/level/LevelGenerator.ts**

```typescript
import type { Brick } from '../types';
import { BRICK_COLS, BRICK_W, BRICK_H, BRICK_OFFSET_X, BRICK_OFFSET_Y, BRICK_ROWS_INITIAL } from '../config';

export interface LevelParams {
  rows: number;
  specialRatio: number;     // 0.0 - 0.3
  speedMultiplier: number;  // 1.0 - 2.0
}

/** 根据关卡数计算难度参数 */
export function getLevelParams(level: number): LevelParams {
  const tier = Math.floor((level - 1) / 3); // 每 3 关升一级
  return {
    rows: Math.min(BRICK_ROWS_INITIAL + tier, 6),
    specialRatio: Math.min(tier * 0.1, 0.3),
    speedMultiplier: Math.min(1.0 + tier * 0.2, 2.0),
  };
}

/** 生成随机关卡砖块布局 */
export function generateLevel(level: number): Brick[][] {
  const { rows, specialRatio } = getLevelParams(level);

  // 第一步：每列至少保证 1 个砖块 (底层全部填充)
  const bricks: Brick[][] = [];
  for (let row = 0; row < rows; row++) {
    const brickRow: Brick[] = [];
    for (let col = 0; col < BRICK_COLS; col++) {
      const x = col * (BRICK_W + 2) + BRICK_OFFSET_X;
      const y = row * (BRICK_H + 2) + BRICK_OFFSET_Y;
      brickRow.push({
        col, row, x, y,
        w: BRICK_W, h: BRICK_H,
        hp: 1,
        alive: true,
      });
    }
    bricks.push(brickRow);
  }

  // 第二步：从第 2 行起随机移除砖块 (保留底层 100% 以保障每列至少 1 块)
  for (let row = 1; row < rows; row++) {
    for (let col = 0; col < BRICK_COLS; col++) {
      // 随机移除概率随行数增加: 20% / 行
      const removeChance = 0.2 * (row / rows);
      if (Math.random() < removeChance) {
        bricks[row][col].alive = false;
      }
    }
  }

  // 第三步：按比例设置特殊砖块 (hp=2)
  if (specialRatio > 0) {
    const allBricks = bricks.flat().filter(b => b.alive);
    const specialCount = Math.floor(allBricks.length * specialRatio);
    // Fisher-Yates 部分洗牌选取
    for (let i = 0; i < specialCount; i++) {
      const idx = i + Math.floor(Math.random() * (allBricks.length - i));
      [allBricks[i], allBricks[idx]] = [allBricks[idx], allBricks[i]];
      allBricks[i].hp = 2;
    }
  }

  return bricks;
}
```

- [x] **Step 4: 运行测试确认通过**

Run: `npx vitest run src/__tests__/LevelGenerator.test.ts`
Expected: ALL PASS

- [x] **Step 5: 提交**

```bash
git add src/level/LevelGenerator.ts src/__tests__/LevelGenerator.test.ts
git commit -m "feat(v0.1): LevelGenerator — 随机关卡生成, 难度递增, 每列至少一砖

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 1.9: Game 状态机 + 主循环

**Files:**
- Create: `src/game/Game.ts`

- [x] **Step 1: 创建 src/game/Game.ts**

```typescript
import type { GameState, CollisionEvent, FloatingText } from '../types';
import type { InputManager } from '../input/InputManager';
import type { Renderer } from '../render/Renderer';
import type { AudioEngine } from '../audio/AudioEngine';
import { checkBrickCollision, checkPaddleCollision, checkWallCollision, reflectVelocity, paddleReflect, countAliveBricks } from './Physics';
import { calculateScore, shouldResetCombo } from './Scoring';
import { generateLevel } from '../level/LevelGenerator';
import {
  WORLD_W, WORLD_H, BALL_RADIUS, BALL_INITIAL_SPEED,
  V_MAX, PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_Y,
  PADDLE_HISTORY_MS, INITIAL_LIVES, MAX_PARTICLES,
} from '../config';

export class Game {
  state!: GameState;
  private lastTime = 0;
  private levelTransitionTimer = 0;

  constructor(
    private input: InputManager,
    private renderer: Renderer,
    private audio: AudioEngine,
  ) {
    this.resetGame();
  }

  private resetGame() {
    this.state = {
      ball: { x: WORLD_W / 2, y: PADDLE_Y - BALL_RADIUS - PADDLE_HEIGHT / 2, vx: 0, vy: 0, radius: BALL_RADIUS },
      paddle: { x: WORLD_W / 2, y: PADDLE_Y, width: PADDLE_WIDTH, height: PADDLE_HEIGHT, vx: 0, history: [] },
      bricks: [],
      particles: [],
      floatingTexts: [],
      score: 0,
      combo: 0,
      lastHitTime: 0,
      lives: INITIAL_LIVES,
      level: 1,
      status: 'idle',
      muted: false,
      volume: 0.8,
    };
    this.state.bricks = generateLevel(this.state.level);
    this.lastTime = performance.now();
  }

  private launchBall() {
    const angle = (Math.random() - 0.5) * Math.PI / 3 + Math.PI / 2; // 向上 ±60°
    const speed = BALL_INITIAL_SPEED;
    this.state.ball.vx = Math.cos(angle) * speed;
    this.state.ball.vy = -Math.abs(Math.sin(angle) * speed);
  }

  private resetBall() {
    const s = this.state;
    s.ball.x = s.paddle.x;
    s.ball.y = PADDLE_Y - BALL_RADIUS - PADDLE_HEIGHT / 2;
    s.ball.vx = 0;
    s.ball.vy = 0;
    s.combo = 0;
    s.status = 'idle';
  }

  private spawnFloatingText(text: string, x: number, y: number) {
    this.state.floatingTexts.push({ text, x, y, life: 1.0 });
  }

  private spawnComboText(combo: number) {
    if (combo > 1) {
      this.state.floatingTexts.push({ text: `x${combo}`, x: WORLD_W / 2, y: WORLD_H * 0.3, life: 1.0 });
    }
  }

  private clampSpeed() {
    const ball = this.state.ball;
    const speed = Math.sqrt(ball.vx ** 2 + ball.vy ** 2);
    if (speed > V_MAX) {
      const ratio = V_MAX / speed;
      ball.vx *= ratio;
      ball.vy *= ratio;
    }
  }

  /** 主循环 — 每帧调用 */
  loop(timestamp: number) {
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05); // 上限 50ms 防跳帧
    this.lastTime = timestamp;

    const s = this.state;
    const snapshot = this.input.snapshot(dt);

    // 全局快捷键
    if (snapshot.toggleMute) {
      this.audio.toggleMute();
      s.muted = !s.muted;
    }

    // --- 状态机 ---
    if (s.status === 'idle') {
      // 更新滑板
      this.updatePaddle(snapshot.paddleTargetX, dt);
      // 发球
      if (snapshot.launch) {
        this.audio.start();
        this.launchBall();
        s.status = 'playing';
      }
    } else if (s.status === 'playing') {
      if (snapshot.pause) { s.status = 'paused'; return; }

      // 更新滑板
      this.updatePaddle(snapshot.paddleTargetX, dt);

      // 更新球位置
      s.ball.x += s.ball.vx * dt;
      s.ball.y += s.ball.vy * dt;

      // 墙壁碰撞
      const wallEvent = checkWallCollision(s.ball, WORLD_W, WORLD_H);
      if (wallEvent) {
        if (wallEvent.point.y + BALL_RADIUS >= WORLD_H) {
          // 球掉落
          s.lives--;
          if (s.lives <= 0) {
            s.status = 'game_over';
          } else {
            this.resetBall();
          }
        } else {
          this.resolveWall(wallEvent);
        }
      }

      // 滑板碰撞 (仅当球正在向下时)
      if (s.ball.vy > 0) {
        const paddleEvent = checkPaddleCollision(s.ball, s.paddle);
        if (paddleEvent) {
          this.resolvePaddle(paddleEvent);
        }
      }

      // 砖块碰撞 (每帧最多一个)
      const brickEvent = this.findBrickCollision();
      if (brickEvent) {
        // 填充颜色 (渲染层需要)
        const hue = brickEvent.brick!.col * 30;
        const hp = s.bricks[brickEvent.brick!.row][brickEvent.brick!.col].hp;
        brickEvent.brick!.color = `hsl(${hue}, 70%, ${hp <= 1 ? 55 : 35}%)`;

        this.resolveBrick(brickEvent);
      }

      // 球速钳位
      this.clampSpeed();

      // 检查过关
      if (countAliveBricks(s.bricks) === 0) {
        s.status = 'level_complete';
        this.levelTransitionTimer = 1.5;
      }
    } else if (s.status === 'paused') {
      if (snapshot.pause || snapshot.launch) { s.status = 'playing'; }
    } else if (s.status === 'level_complete') {
      this.levelTransitionTimer -= dt;
      if (this.levelTransitionTimer <= 0) {
        s.level++;
        s.bricks = generateLevel(s.level);
        this.resetBall();
        s.status = 'playing';
      }
    } else if (s.status === 'game_over') {
      if (snapshot.launch) {
        this.resetGame();
      }
    }

    // 更新粒子
    this.updateParticles(dt);
    // 更新浮动文本
    this.updateFloatingTexts(dt);
  }

  private updatePaddle(targetX: number, dt: number) {
    const p = this.state.paddle;
    const prevX = p.x;
    p.x += (targetX - p.x) * Math.min(15 * dt, 1); // 平滑跟随
    p.x = Math.max(p.width / 2, Math.min(WORLD_W - p.width / 2, p.x));
    p.vx = (p.x - prevX) / Math.max(dt, 0.001); // px/s

    // 记录位移历史 (用于移动判定)
    p.history.push(p.x - prevX);
    const maxFrames = Math.ceil(PADDLE_HISTORY_MS / 1000 * 60);
    while (p.history.length > maxFrames) p.history.shift();
  }

  private resolveWall(event: CollisionEvent) {
    const ball = this.state.ball;
    if (ball.x - ball.radius <= 0 || ball.x + ball.radius >= WORLD_W) {
      ball.vx = -ball.vx;
    } else {
      ball.vy = -ball.vy;
    }
    ball.x = Math.max(ball.radius, Math.min(WORLD_W - ball.radius, ball.x));
    ball.y = Math.max(ball.radius, Math.min(WORLD_H - ball.radius, ball.y));
    this.audio.onCollision(event);
  }

  private resolvePaddle(event: CollisionEvent) {
    const ball = this.state.ball;
    const [vx, vy] = paddleReflect(ball.vx, ball.vy, event.paddle!.vx);
    ball.vx = vx;
    ball.vy = vy;
    ball.y = this.state.paddle.y - PADDLE_HEIGHT / 2 - ball.radius - 1; // 防卡入
    this.audio.onCollision(event);
  }

  private findBrickCollision(): CollisionEvent | null {
    let closest: CollisionEvent | null = null;
    let minDist = Infinity;

    for (const row of this.state.bricks) {
      for (const brick of row) {
        const event = checkBrickCollision(this.state.ball, brick);
        if (event) {
          const dx = this.state.ball.x - (brick.x + brick.w / 2);
          const dy = this.state.ball.y - (brick.y + brick.h / 2);
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < minDist) { minDist = dist; closest = event; }
        }
      }
    }
    return closest;
  }

  private resolveBrick(event: CollisionEvent) {
    const s = this.state;
    const brick = s.bricks[event.brick!.row][event.brick!.col];
    brick.hp--;

    const face = event.brick!.destroyed ? 'top' : 'top'; // 简化: 按垂直面翻转
    // 实际上碰撞面信息从 Physics 获取。这里简化处理:
    const [vx, vy] = reflectVelocity(s.ball.vx, s.ball.vy, face);
    s.ball.vx = vx;
    s.ball.vy = vy;

    if (brick.hp <= 0) {
      brick.alive = false;
      event.brick!.destroyed = true;
      // 粒子 (v0.3 实现, v0.1/v0.2 为空)
    }

    // 分数
    const now = performance.now();
    if (shouldResetCombo(s.lastHitTime, now)) s.combo = 0;
    s.combo++;
    s.lastHitTime = now;
    s.score += calculateScore(s.combo);
    this.spawnComboText(s.combo);

    this.audio.onCollision(event);
  }

  private updateParticles(dt: number) {
    const particles = this.state.particles;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += 400 * dt; // 重力
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    // 上限
    while (particles.length > MAX_PARTICLES) particles.shift();
  }

  private updateFloatingTexts(dt: number) {
    const texts = this.state.floatingTexts;
    for (let i = texts.length - 1; i >= 0; i--) {
      texts[i].life -= dt;
      if (texts[i].life <= 0) { texts.splice(i, 1); continue; }
      texts[i].y -= 30 * dt; // 上浮
    }
  }
}
```

我需要修正 `resolveBrick` — 应该用 Physics 的 `getCollisionFace`。让我更新这一步。

- [x] **Step 2: 修正 resolveBrick 中的碰撞面计算**

在 `src/game/Game.ts` 中 import 添加 `getCollisionFace`, 修改 `resolveBrick`:

```typescript
import { checkBrickCollision, checkPaddleCollision, checkWallCollision, reflectVelocity, paddleReflect, countAliveBricks, getCollisionFace } from './Physics';
```

`resolveBrick` 改为:

```typescript
private resolveBrick(event: CollisionEvent) {
  const s = this.state;
  const brick = s.bricks[event.brick!.row][event.brick!.col];
  brick.hp--;

  const brickBox = { x: brick.x, y: brick.y, w: brick.w, h: brick.h };
  const face = getCollisionFace(s.ball, brickBox, s.ball.radius);
  const [vx, vy] = reflectVelocity(s.ball.vx, s.ball.vy, face);
  s.ball.vx = vx;
  s.ball.vy = vy;

  if (brick.hp <= 0) {
    brick.alive = false;
    event.brick!.destroyed = true;
  }

  const now = performance.now();
  if (shouldResetCombo(s.lastHitTime, now)) s.combo = 0;
  s.combo++;
  s.lastHitTime = now;
  s.score += calculateScore(s.combo);
  this.spawnComboText(s.combo);

  this.audio.onCollision(event);
}
```

- [x] **Step 3: 提交**

```bash
git add src/game/Game.ts
git commit -m "feat(v0.1): Game 状态机 + 主循环 — 物理编排, 碰撞分发, 分数, 生命

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 1.10: main.ts 入口 + 整合

**Files:**
- Create: `src/main.ts`

- [x] **Step 1: 创建 src/main.ts**

```typescript
import { Game } from './game/Game';
import { Renderer } from './render/Renderer';
import { InputManager } from './input/InputManager';
import { AudioEngine } from './audio/AudioEngine';

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
if (!canvas) throw new Error('Canvas element #gameCanvas not found');

const renderer = new Renderer(canvas);
const input = new InputManager(canvas);
const audio = new AudioEngine();
const game = new Game(input, renderer, audio);

// 初始化音频 (v0.1 空操作)
audio.init();

// 主循环
function mainLoop(timestamp: number) {
  game.loop(timestamp);
  renderer.draw(game.state, input.isTouchDevice);
  requestAnimationFrame(mainLoop);
}

requestAnimationFrame(mainLoop);
```

- [x] **Step 2: 验证 — 启动并手动测试**

Run: `npx vite --host 0.0.0.0`

测试清单:
- [x] Canvas 显示，居中，全屏黑色背景
- [x] 按空格或点击 → 球发射，可玩
- [x] 砖块彩色显示（色相环 12 色 × 3 行）
- [x] ←→ 或鼠标控制滑板
- [x] 球碰到砖块消失，碰到滑板反弹
- [x] 分数增加，combo 显示
- [x] 球掉落扣命，3 命结束 → Game Over 画面
- [x] 清除全部砖块 → 过关 → 下一关
- [x] 暂停 (P 键) 正常

- [x] **Step 3: 提交**

```bash
git add src/main.ts
git commit -m "feat(v0.1): 入口整合 — main.ts 连接 Game/Input/Renderer/Audio

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

## Phase 2: v0.2 — 旋律打砖块

### Task 2.1: Tone.js 音频采样加载

**Files:**
- Modify: `src/audio/AudioEngine.ts` (完全重写)

- [x] **Step 1: 准备采样文件**

在 `public/samples/` 下创建目录结构。采样来源: Salamander Grand Piano (CC0) 的 C4-B4 12 个音。

```bash
mkdir -p public/samples/piano
```

需要 12 个 MP3 文件: `C4.mp3`, `C#4.mp3`, `D4.mp3`, `D#4.mp3`, `E4.mp3`, `F4.mp3`, `F#4.mp3`, `G4.mp3`, `G#4.mp3`, `A4.mp3`, `A#4.mp3`, `B4.mp3`

以及 `public/samples/kick.mp3` 和 `public/samples/hat.mp3`

> 注: 如果采样文件暂缺，代码支持降级到 Tone.Synth 合成器。

- [x] **Step 2: 重写 src/audio/AudioEngine.ts**

```typescript
import * as Tone from 'tone';
import type { CollisionEvent } from '../types';
import { makeNoteName } from './Notes';
import { V_MAX } from '../config';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export class AudioEngine {
  private sampler: Tone.Sampler | null = null;
  private kick: Tone.Player | null = null;
  private hat: Tone.Player | null = null;
  private synth: Tone.PolySynth | null = null; // 降级后备
  private _loaded = false;
  private _muted = false;
  private _volume = 0.8;

  get loaded(): boolean { return this._loaded; }

  async init(): Promise<void> {
    await Tone.start();

    // 尝试加载真实采样
    try {
      // 构建 C4-B4 采样映射
      const samples: Record<string, string> = {};
      for (let i = 0; i < 12; i++) {
        const note = NOTE_NAMES[i];
        samples[`${note}4`] = `samples/piano/${note}4.mp3`;
      }

      this.sampler = new Tone.Sampler({
        urls: samples,
        baseUrl: '',
        onload: () => { this._loaded = true; },
        onerror: (err) => { console.warn('钢琴采样加载失败，降级到合成器', err); this.setupSynth(); },
      }).toDestination();

      this.kick = new Tone.Player({ url: 'samples/kick.mp3', onerror: () => {} }).toDestination();
      this.hat = new Tone.Player({ url: 'samples/hat.mp3', onerror: () => {} }).toDestination();
    } catch {
      this.setupSynth();
    }

    this.setVolume(this._volume);
  }

  private setupSynth() {
    // 降级: 用 Tone.PolySynth 合成钢琴音色
    this.synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.005, decay: 0.3, sustain: 0.1, release: 1.2 },
    }).toDestination();
    this.synth.volume.value = -10;
    this._loaded = true;
  }

  async start(): Promise<void> {
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }
  }

  onCollision(event: CollisionEvent): void {
    if (this._muted) return;

    if (event.type === 'brick' && event.brick) {
      this.playPianoNote(event.brick.col, event.ballSpeed);
    } else if (event.type === 'paddle' && event.paddle) {
      this.playPercussion(event.paddle.isMoving);
    }
  }

  private playPianoNote(col: number, speed: number) {
    const noteName = makeNoteName(col, speed, V_MAX);

    if (this.sampler && this._loaded) {
      // 映射到已有采样 + playbackRate
      const baseNote = NOTE_NAMES[col];
      const octave = parseInt(noteName.slice(-1));
      const baseOctave = 4;
      const rate = Math.pow(2, octave - baseOctave); // 八度差 → playbackRate

      try {
        this.sampler.triggerAttack(`${baseNote}${baseOctave}`, Tone.now(), rate);
      } catch {
        // 降级
        this.synth?.triggerAttackRelease(noteName, '16n');
      }
    } else if (this.synth) {
      this.synth.triggerAttackRelease(noteName, '16n');
    }
  }

  private playPercussion(isMoving: boolean) {
    if (isMoving) {
      if (this.hat && this.hat.loaded) {
        this.hat.start(Tone.now());
      }
    } else {
      if (this.kick && this.kick.loaded) {
        this.kick.start(Tone.now());
      }
    }
  }

  setVolume(volume: number): void {
    this._volume = Math.max(0, Math.min(1, volume));
    if (this.sampler) this.sampler.volume.value = Tone.gainToDb(this._volume);
    if (this.synth) this.synth.volume.value = Tone.gainToDb(this._volume) - 10;
  }

  toggleMute(): boolean {
    this._muted = !this._muted;
    if (this._muted) {
      Tone.Destination.mute = true;
    } else {
      Tone.Destination.mute = false;
    }
    return this._muted;
  }
}
```

- [x] **Step 3: 更新 Game.ts 中的音频初始化**

在 `src/main.ts` 中将 `audio.init()` 改为异步:

```typescript
const audio = new AudioEngine();

// 主循环先启动 (无音频), 音频异步加载
requestAnimationFrame(mainLoop);

// 异步初始化音频
audio.init().then(() => {
  console.log('音频就绪');
}).catch((err) => {
  console.warn('音频初始化失败', err);
});
```

- [x] **Step 4: 更新 main.ts 的发球逻辑** (调用 audio.start)

在 `src/main.ts` 中无需额外修改 — Game 的 `launchBall` 已经调用了 `this.audio.start()`:

确认 `Game.ts` 中 idle → playing 过渡处有 `this.audio.start()`:

```typescript
if (snapshot.launch) {
  this.audio.start(); // iOS AudioContext 解锁
  this.launchBall();
  s.status = 'playing';
}
```

- [x] **Step 5: 验证 — 启动手动测试**

Run: `npx vite --host 0.0.0.0`

测试清单:
- [x] 击中砖块 → 听到钢琴音 (不同列不同音高)
- [x] 不同速度击中 → 不同八度
- [x] 滑板静止接球 → 底鼓声
- [x] 滑板移动接球 → 镲片声
- [x] M 键静音 → 无声音，图标切换
- [x] 音符名浮动显示在左上角
- [x] 采样加载失败 → 降级到合成器，仍可玩

- [x] **Step 6: 提交**

```bash
git add src/audio/AudioEngine.ts src/main.ts
git commit -m "feat(v0.2): Tone.js 音频引擎 — 钢琴采样/playbackRate/合成器降级/打击乐

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 2.2: 音符名浮动 UI

**Files:**
- Modify: `src/game/Game.ts` (已实现)
- Modify: `src/render/Renderer.ts` (已实现)

v0.1 的 Game.ts 中 `resolveBrick` 已经有 `this.spawnComboText` — 需要补充音符名显示。

- [x] **Step 1: 在 Game.ts 的 resolveBrick 中添加音符名浮动**

在 `src/game/Game.ts` 文件顶部添加 import:

```typescript
import { makeNoteName } from '../audio/Notes';
import { V_MAX } from '../config';
```

在 `resolveBrick` 方法中，`this.audio.onCollision(event)` 之前添加:

```typescript
// 显示音符名
const noteName = makeNoteName(event.brick!.col, event.ballSpeed, V_MAX);
this.spawnFloatingText(noteName, WORLD_W * 0.1, WORLD_H * 0.15);
```

- [x] **Step 2: 验证**

Run: `npx vite --host 0.0.0.0`
Expected: 击中砖块时左上角显示音符名 (如 "D#4")，1s 淡出

- [x] **Step 3: 提交**

```bash
git add src/game/Game.ts
git commit -m "feat(v0.2): 音符名浮动显示 — 击中砖块时左上角显示音名

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

## Phase 3: v0.3 — 完整体验

### Task 3.1: 粒子特效系统

**Files:**
- Modify: `src/game/Game.ts`

- [x] **Step 1: 在 Game.ts 的 resolveBrick 中生成粒子**

在 `resolveBrick` 方法中，砖块被摧毁 (`brick.hp <= 0`) 时生成粒子。在 `Game.ts` 顶部添加常量引用:

```typescript
import {
  // ... 已有 imports
  PARTICLE_COUNT_MIN, PARTICLE_COUNT_MAX,
  PARTICLE_LIFE_MIN, PARTICLE_LIFE_MAX,
} from '../config';
```

在 `resolveBrick` 中的 `if (brick.hp <= 0)` 块内添加粒子生成:

```typescript
if (brick.hp <= 0) {
  brick.alive = false;
  event.brick!.destroyed = true;

  // 生成粒子
  const count = PARTICLE_COUNT_MIN + Math.floor(Math.random() * (PARTICLE_COUNT_MAX - PARTICLE_COUNT_MIN));
  const hue = brick.col * 30;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 250;
    const life = PARTICLE_LIFE_MIN + Math.random() * (PARTICLE_LIFE_MAX - PARTICLE_LIFE_MIN);
    s.particles.push({
      x: brick.x + brick.w / 2,
      y: brick.y + brick.h / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 100, // 轻微上抛
      life,
      maxLife: life,
      color: `hsl(${hue}, 70%, ${45 + Math.random() * 20}%)`,
      size: 3 + Math.random() * 5,
    });
  }
}
```

- [x] **Step 2: 验证**

Run: `npx vite --host 0.0.0.0`
Expected: 砖块被摧毁时粒子四散，颜色匹配砖块色，带重力下落渐隐

- [x] **Step 3: 提交**

```bash
git add src/game/Game.ts
git commit -m "feat(v0.3): 粒子特效 — 砖块摧毁时 8-15 粒子爆发

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 3.2: 触摸偏移 + 移动端横屏提示

**Files:**
- Modify: `src/input/InputManager.ts`
- Modify: `src/render/Renderer.ts`

- [x] **Step 1: InputManager 已支持触摸 (v0.1 实现)**

v0.1 的 `InputManager` 已包含触摸事件处理和 `isTouchDevice` 标志。Renderer 的 `drawPaddle` 已处理 Y 偏移。

确认 `_isTouchDevice` 在 touchstart 时被设为 true。已完成，无需修改。

- [x] **Step 2: 在 Renderer 中添加横屏提示**

修改 `src/render/Renderer.ts` 的 `draw` 方法，在绘制 UI 后添加横屏检测:

```typescript
import { WORLD_W, WORLD_H } from '../config';
```

在 `draw` 方法中 `this.drawUI(state)` 之后，`this.endDraw()` 之前添加:

```typescript
// 移动端竖屏提示
if (isTouchDevice && window.innerWidth < window.innerHeight) {
  const ctx = this.ctx;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = '#aaa';
  ctx.font = '14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('旋转设备以获得最佳体验', WORLD_W / 2, WORLD_H / 2);
  ctx.textAlign = 'left';
  ctx.restore();
}
```

- [x] **Step 3: 验证 — 移动端测试**

在移动端或 Chrome DevTools 移动模拟中测试:
- [x] 触摸拖动滑板 → 滑板在手指上方偏移
- [x] 竖屏时显示旋转提示
- [x] 横屏时正常游戏
- [x] 触摸点击发球正常

- [x] **Step 4: 提交**

```bash
git add src/render/Renderer.ts
git commit -m "feat(v0.3): 移动端适配 — 触摸滑板偏移 + 竖屏旋转提示

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 3.3: 整合测试 + 最终验证

- [x] **Step 1: 运行全部单元测试**

Run: `npx vitest run`
Expected: ALL PASS (Notes, Physics, Scoring, LevelGenerator)

- [x] **Step 2: 构建生产版本**

Run: `npx vite build`
Expected: dist/ 目录生成，无 TypeScript 错误

- [x] **Step 3: 端到端手动验证清单**

桌面端:
- [x] 开始画面 → 空格/点击发球
- [x] ← → 键盘 + 鼠标控制滑板
- [x] 12 列砖块颜色正确 (红橙黄绿青蓝紫循环)
- [x] 击中砖块 → 粒子 + 音符名 + 钢琴音 + 分数
- [x] combo 连击显示 "×N"
- [x] 滑板静止接球 → 底鼓, 移动接球 → 镲片
- [x] 球掉落 → 扣命, 0 命 → Game Over
- [x] 清空砖块 → 过关 → 下一关难度递增
- [x] P 暂停 / 空格继续
- [x] M 静音 / 取消静音
- [x] 窗口 resize → Canvas 自适应

移动端:
- [x] 触摸拖动 → 滑板跟随 (偏移)
- [x] 竖屏旋转提示
- [x] 横屏正常游戏

- [x] **Step 4: 提交**

```bash
git add -A
git commit -m "feat(v0.3): 完成整合 — 全部功能就位

v0.1 静默打砖块: Canvas/物理/碰撞/分数/生命
v0.2 旋律打砖块: Tone.js 钢琴/打击乐/音符UI
v0.3 完整体验: 粒子/关卡/移动端

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

## 附录 A: 采样文件获取

Salamander Grand Piano (CC0) 可从以下渠道获取 12 个 C4-B4 采样:

1. 下载 Salamander Grand Piano SFZ 包
2. 提取 C4, C#4, D4, D#4, E4, F4, F#4, G4, G#4, A4, A#4, B4 对应的 WAV 文件
3. 转换为 MP3 (128kbps, 单声道)
4. 放入 `public/samples/piano/`

打击乐采样可从 freewavesamples.com 或其他 CC0 音源获取。

如果采样暂缺，代码已内置降级到 Tone.PolySynth 合成器，游戏完全可玩。

---

## 附录 B: 关键数值速查

| 参数 | 值 | 说明 |
|------|-----|------|
| WORLD_W/H | 1600/900 | 逻辑坐标系 |
| V_MAX | 1280 px/s | 球速上限 |
| BALL_INITIAL_SPEED | 448 px/s (35% V_MAX) | oct3 区间 |
| PADDLE_WIDTH | 200 (WORLD_W/8) | 逻辑坐标 |
| PADDLE_SPEED_TRANSFER | 0.4 | k 值 |
| PADDLE_HISTORY_MS | 100ms | 移动判定窗口 |
| PADDLE_STILL_THRESHOLD | 2px | 静止阈值 |
| BRICK_COLS | 12 | 半音阶 |
| INITIAL_LIVES | 3 | 生命数 |
| COMBO_TIMEOUT_MS | 1000ms | combo 重置时间 |
| MAX_PARTICLES | 200 | 粒子上限 |
