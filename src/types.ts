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

// 砖块二维数组辅助类型: rows[col] 而非 cols[row]
export type BrickRow = Brick[];
export type BrickGrid = BrickRow[];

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
  vx: number;           // 当前帧水平速度 (px/s)
  history: number[];     // 最近每帧水平位移 (px), 窗口 = PADDLE_HISTORY_MS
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
  bricks: BrickGrid;          // bricks[row][col]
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
