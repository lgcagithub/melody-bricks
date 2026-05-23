# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Vite 开发服务器 (hot reload)
npm run build        # TypeScript 检查 + Vite 生产构建
npm run preview      # 预览生产构建
npm run deploy       # 构建 + 推送 dist 到 gh-pages 分支 (GitHub Pages)
npm test             # vitest run — 全量单测
npm run test:watch   # vitest — 监听模式
npx vitest run src/__tests__/<file>.test.ts  # 运行单个测试文件
```

## Architecture

```
src/
├── main.ts              # 入口: 创建 Game/Renderer/Input/Audio, 启动 rAF 循环
├── config.ts            # 全局常量 (逻辑坐标 1600×900, 物理参数, 砖块/粒子配置)
├── types.ts             # 所有共享类型 (CollisionEvent 是关键胶水类型)
├── game/
│   ├── Game.ts          # 状态机 + 主循环编排 (idle/playing/paused/level_complete/game_over)
│   ├── Physics.ts       # 纯函数: AABB碰撞检测, 碰撞面判断, 速度反射
│   └── Scoring.ts       # 纯函数: 分数计算, combo 超时判定
├── audio/
│   ├── AudioEngine.ts   # Tone.js 封装: Sampler加载/playbackRate变速/合成器降级/打击乐
│   └── Notes.ts         # 纯函数: 列→音名, 速度→八度映射 (等分线性, oct2-6)
├── render/
│   └── Renderer.ts      # Canvas 2D 绘制: 逻辑坐标缩放, 砖块/球/滑板/粒子/浮动文本/UI覆盖层
├── input/
│   └── InputManager.ts  # 键盘+鼠标+触摸统一抽象, 输出 InputSnapshot
├── level/
│   └── LevelGenerator.ts # 纯函数: 随机关卡生成, 难度递增曲线
└── __tests__/           # 4 个测试文件 45 tests (Notes/Physics/Scoring/LevelGenerator)
```

## Module Communication (thin Game orchestrator pattern)

```
requestAnimationFrame
  └─ Game.loop(dt)
       ├─ input.snapshot(dt)          → InputSnapshot
       ├─ physics functions           → CollisionEvent[]  (返回值，非事件总线)
       ├─ audio.onCollision(event)    → 钢琴音 / 打击乐
       ├─ score updates               → 直接写 GameState
       └─ renderer.draw(state, touch) → 纯读取渲染
```

- **Game** 持 state (GameState)，是唯一的可变状态持有者
- **Physics/Notes/Scoring/LevelGenerator** 是纯函数，不持有状态
- **CollisionEvent** 是 Physics→Audio/Renderer 之间的胶水类型
- **Renderer 不直接被 Game 调用** — main.ts 在每帧中读取 `game.state` 后调用 `renderer.draw()`

## Key Details

- **逻辑坐标系**: 固定 1600×900，渲染层 `ctx.scale()` 映射到物理 Canvas。v_max = 1280 px/s
- **音源降级**: 优先加载 `public/samples/piano/C4.mp3` 等 12 个采样 + playbackRate 变速；加载失败降级到 `Tone.PolySynth`
- **滑板静止判定**: 100ms 时间窗口内累积位移 < 2px → 静止 → 底鼓；≥ 2px → 移动 → 镲片
- **滑板 idle 锁定**: idle 状态下不调用 `updatePaddle()`，发球前滑板不可移动
- **难度递增**: 每 3 关 +1 行(上限 6)、+10% 特殊砖比例(上限 30%)、+0.2 球速倍率(上限 2.0)
- **测试策略**: 仅测纯逻辑函数。不测 Canvas 渲染、Tone.js 音频、DOM 输入
