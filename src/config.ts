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
