# 旋律打砖块 — 实现设计

2026-05-23 | 来源: brainstorming + OpenSpec artifacts

---

## 1. 架构概览

### 1.1 模块通信：薄 Game 编排器 + 碰撞返回值 + 共享 GameState

```
requestAnimationFrame → Game.gameLoop(dt)
  ├─ ① input.update(state)            // 写滑板目标位置
  ├─ ② events = physics.update(state)  // 返回 CollisionEvent[]
  ├─ ③ 分发碰撞:
  │      audio.onCollision(event)
  │      renderer.onCollision(event)
  │      state.score += ...
  │      state.combo += ...
  ├─ ④ audio.update()                 // 全局音量等
  └─ ⑤ renderer.draw(state)           // 纯读取渲染
```

**为什么不是事件总线**: 调试碰撞事件时，显式返回值可追踪、类型安全。共享状态用于位置/分数等简单写操作，不需要事件绕路。

**Game 的边界**: 只负责调用顺序和事件分发，不含物理/渲染/音频逻辑，目标 ~60 行。

### 1.2 核心类型

```typescript
interface CollisionEvent {
  type: 'brick' | 'paddle' | 'wall';
  brick?: { col: number; row: number; color: string; destroyed: boolean };
  paddle?: { velocityX: number; isMoving: boolean };
  point: { x: number; y: number };
  ballSpeed: number;  // 用于八度映射
}

interface GameState {
  ball: { x: number; y: number; vx: number; vy: number; radius: number };
  paddle: { x: number; y: number; width: number; history: number[] };
  bricks: Brick[][];  // [row][col]
  particles: Particle[];
  score: number;
  combo: number;
  lives: number;
  level: number;
  status: 'idle' | 'playing' | 'paused' | 'level_complete' | 'game_over';
  mute: boolean;
  volume: number;
}
```

### 1.3 逻辑坐标系

- 游戏世界固定 **1600 × 900** 逻辑坐标
- `v_max = 1600 × 0.8 = 1280 px/s`，是永恒常量
- 渲染层 `ctx.scale(scaleX, scaleY)` 映射到物理 Canvas
- 物理 Canvas 尺寸 = CSS 尺寸 × `devicePixelRatio`
- CSS 尺寸 = 窗口自适应，保持 16:9 居中

---

## 2. 构建策略：垂直切片

### v0.1 — 静默打砖块

**产物**: 可玩、有分数、有生命、没声音

| 任务 | 依赖 |
|------|------|
| Vite + TypeScript 项目骨架 | - |
| Canvas 自适应渲染 (逻辑坐标 1600×900) | 项目骨架 |
| Ball/Paddle/Brick 数据类 | - |
| Physics: AABB 碰撞检测 + 碰撞响应 | 数据类 |
| Keyboard/Mouse 输入 | - |
| Game 状态机 + 主循环 | 全部以上 |
| 分数 (100 + combo×50) + 3条命 | Game |
| CollisionEvent 类型定义 (预留) | - |
| AudioEngine 空壳接口 (预留) | - |
| Notes 工具函数: 列→音名, 速度→八度 (预留) | - |
| Paddle 位移历史追踪 (预留) | Paddle |

### v0.2 — 旋律打砖块

**产物**: 核心音乐机制完整

| 任务 | 依赖 |
|------|------|
| Tone.js 引入 + AudioEngine 实现 | v0.1 |
| 12个钢琴采样加载 (C4-B4) + playbackRate 变速 | AudioEngine |
| 底鼓 + 镲片采样加载 | AudioEngine |
| 碰撞分发: 砖块→钢琴, 滑板→打击乐 | AudioEngine + CollisionEvent |
| 音量控制 + 静音切换 | AudioEngine |
| 音符名浮动 UI (左上角 1s 淡出) | Renderer |

### v0.3 — 完整体验

**产物**: 全部功能就位

| 任务 | 依赖 |
|------|------|
| 粒子特效系统 (8-15粒子, 重力, 继承砖块色) | v0.1 Renderer |
| 关卡生成器: 12列×N行, 每列≥1砖, 特殊砖块 | v0.1 |
| 难度递增曲线 (行数/特殊砖比例/球速倍率) | 关卡生成 |
| 关卡过渡动画 | Game + Renderer |
| 暂停覆盖层 + GameOver 画面 | Renderer |
| 触摸输入 + 移动端滑板偏移 | Input |
| 横屏提示 | Renderer |
| 移动端测试 + 性能优化 | 全部 |

---

## 3. 音源方案

### 3.1 钢琴

- **C4-B4**: 12 个真实采样 (~400KB MP3)，`Tone.Sampler` 加载
- **oct3**: `playbackRate = 0.5`
- **oct5**: `playbackRate = 2`
- **oct2**: `playbackRate = 0.25`
- **oct6**: `playbackRate = 4`
- **降级**: 采样加载失败 → `Tone.PolySynth` 合成器后备
- **复音数**: 8

### 3.2 打击乐

- 底鼓: 1 个采样 (~50KB)
- 镲片: 1 个采样 (~30KB)
- `Tone.Player` 或轻量 `Tone.Sampler` 触发

### 3.3 音符映射

```
列索引: 0  1  2  3  4  5  6  7  8  9  10 11
音名:   C  C# D  D# E  F  F# G  G# A  A# B

八度区间 (等分线性):
  [0.00, 0.20) v_max → oct2
  [0.20, 0.40) v_max → oct3
  [0.40, 0.60) v_max → oct4
  [0.60, 0.80) v_max → oct5
  [0.80, 1.00] v_max → oct6
```

### 3.4 滑板状态判定

- 维护最近 ~100ms (6帧@60fps) 的滑板水平位移累积
- 累积 < 2px → 静止 → 底鼓
- 累积 ≥ 2px → 移动 → 镲片

---

## 4. 测试策略

仅对**纯逻辑函数**编写单元测试 (vitest):

- `Notes.colToNote(col)` — 列索引 → 音名
- `Notes.speedToOctave(speed, vMax)` — 速度 → 八度边界
- `Physics.detectCollision(ball, brick)` — AABB 碰撞检测 + 碰撞面判断
- `LevelGenerator.generate(level)` — 关卡生成约束 (每列≥1砖、行数、特殊砖比例)
- `Scoring.calculate(base, combo)` — 分数计算 + combo 超时

不测: Canvas 渲染、Tone.js 音频、DOM/触摸输入。

---

## 5. 目录结构

```
melody-bricks/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── samples/
│       ├── piano/          # C4-B4 12个MP3
│       ├── kick.mp3
│       └── hat.mp3
├── src/
│   ├── main.ts
│   ├── config.ts           # 全局常量 (v_max, 逻辑尺寸, 颜色等)
│   ├── types.ts            # CollisionEvent, GameState 等
│   ├── game/
│   │   ├── Game.ts         # 状态机 + 主循环编排
│   │   ├── Ball.ts
│   │   ├── Paddle.ts
│   │   ├── Brick.ts
│   │   ├── Physics.ts      # 碰撞检测 + 响应
│   │   └── Scoring.ts      # 分数 + combo
│   ├── audio/
│   │   ├── AudioEngine.ts  # Tone.js 封装
│   │   └── Notes.ts        # 列→音名, 速度→八度
│   ├── render/
│   │   ├── Renderer.ts     # Canvas 管理 + 绘制调度
│   │   ├── drawBricks.ts
│   │   ├── drawBall.ts
│   │   ├── drawPaddle.ts
│   │   ├── drawParticles.ts
│   │   └── drawUI.ts
│   ├── input/
│   │   └── InputManager.ts # 键盘 + 鼠标 + 触摸 → 归一化
│   └── level/
│       └── LevelGenerator.ts
└── src/__tests__/
    ├── Notes.test.ts
    ├── Physics.test.ts
    ├── LevelGenerator.test.ts
    └── Scoring.test.ts
```

---

## 6. 风险与缓解

| 风险 | 缓解 |
|------|------|
| playbackRate ×4 钢琴音色劣化 | oct6 本身音域极高，钢琴原声也短促，听感差异小；如不可接受可额外加载 oct6 采样 |
| iOS Safari AudioContext 锁定 | 首次点击"开始"时调用 `Tone.start()` |
| 快速连续碰撞时音频重叠 | 复音数限制 8 |
| 低端移动设备 Canvas 性能 | 粒子数上限 200，60fps→30fps 降级容忍 |
| 采样文件托管 | 全部本地 `public/samples/`，不依赖 CDN |
