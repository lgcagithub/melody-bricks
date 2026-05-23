## Purpose

游戏核心系统：主循环、状态机、物理引擎、碰撞检测、生命和分数管理。

## Requirements

### Requirement: 游戏主循环

系统 SHALL 以 `requestAnimationFrame` 驱动游戏主循环，每帧依次执行输入采集、物理更新、碰撞检测、音效触发、渲染绘制。

#### Scenario: 正常帧循环

- **WHEN** 游戏处于运行状态且浏览器可用
- **THEN** 每帧调用 InputManager 采集输入、调用 Physics 更新位置、检测碰撞并触发音效、调用 Renderer 绘制到 Canvas

#### Scenario: 暂停状态

- **WHEN** 游戏处于暂停状态
- **THEN** 物理更新和碰撞检测暂停，渲染继续绘制暂停前的画面及暂停提示

### Requirement: 游戏状态机

系统 SHALL 维护以下游戏状态：`idle`（等待开始）、`playing`（运行中）、`paused`（暂停）、`level_complete`（过关等待下一关）、`game_over`（生命耗尽）。

#### Scenario: 从 idle 到 playing

- **WHEN** 用户在 idle 状态按下发球键或点击发球
- **THEN** 状态切换为 playing，球从滑板中央发射，并调用 `Tone.start()` 解锁音频

#### Scenario: 从 playing 到 paused

- **WHEN** 用户在 playing 状态按下暂停键
- **THEN** 状态切换为 paused，游戏循环暂停更新，渲染显示暂停覆盖层

#### Scenario: 从 level_complete 到 playing

- **WHEN** 当前关卡所有砖块被清除后自动过渡或用户点击继续
- **THEN** 生成新关卡砖块布局，难度递增，球重置到滑板位置，状态切换为 playing

### Requirement: 球的物理行为

系统 SHALL 控制球以恒定速度移动，碰到上、左、右墙时反弹对应速度分量。球速度无自然衰减但有上限 v_max。

#### Scenario: 球碰到上墙反弹

- **WHEN** 球的 y 坐标 ≤ 0
- **THEN** vy 取反，球向下反弹

#### Scenario: 球碰到左右墙反弹

- **WHEN** 球的 x 坐标 ≤ 0 或 ≥ Canvas 宽度
- **THEN** vx 取反，球水平反弹

#### Scenario: 球掉落

- **WHEN** 球的 y 坐标 > Canvas 高度
- **THEN** 触发掉球事件，扣除一条生命，若生命 > 0 则球重置到滑板位置并进入 idle，若生命 = 0 则进入 game_over

### Requirement: 滑板与球的碰撞

系统 SHALL 在球与滑板碰撞时翻转 vy，并将滑板水平速度的 k 倍（k=0.4）叠加到球的 vx 上。

#### Scenario: 球击中静止滑板

- **WHEN** 球与滑板发生碰撞且滑板在过去 100ms 内累积水平位移 < 2px
- **THEN** vy 翻转，vx 不变，触发底鼓音效

#### Scenario: 球击中移动中滑板

- **WHEN** 球与滑板发生碰撞且滑板在过去 100ms 内累积水平位移 ≥ 2px
- **THEN** vy 翻转，vx = -vx + k × v_paddle，触发镲片音效

### Requirement: 砖块碰撞

系统 SHALL 在球与砖块碰撞时：判断碰撞面、翻转对应速度分量、标记砖块为已击中（减少耐久度或直接摧毁）、触发对应的钢琴音效和粒子特效。

#### Scenario: 击中普通砖块

- **WHEN** 球与普通砖块（耐久度=1）发生碰撞
- **THEN** 砖块被摧毁，根据碰撞面翻转 vx 或 vy，触发该列对应音符的钢琴音，生成粒子特效，分数增加

#### Scenario: 击中特殊砖块（耐久度=2）

- **WHEN** 球与特殊砖块（耐久度=2）发生碰撞
- **THEN** 砖块耐久度减 1，视觉上变暗或出现裂纹，根据碰撞面翻转 vx 或 vy，触发音符和粒子特效，分数增加

### Requirement: 碰撞检测

系统 SHALL 使用 AABB（轴对齐包围盒）检测球与砖块、球与滑板的碰撞，每帧最多处理一次砖块碰撞以避免穿透。

#### Scenario: 球同时接触两个相邻砖块

- **WHEN** 球在一帧内与两个相邻砖块的包围盒重叠
- **THEN** 仅处理穿透距离最小的那个砖块的碰撞

### Requirement: 生命系统

系统 SHALL 维护 3 条生命，每次球掉落扣 1 条，生命归零时游戏结束。

#### Scenario: 球掉落扣命

- **WHEN** 球从底部掉落
- **THEN** 生命数减 1，若剩余生命 > 0 则球和滑板重置，若剩余生命 = 0 则进入 game_over 状态并显示最终分数

### Requirement: 分数系统

系统 SHALL 在每次击中砖块时加分，基础分 100，连击加成（combo × 50 额外分），连续击中间隔 > 1s 则 combo 重置。

#### Scenario: 连续击中

- **WHEN** 用户在上次击中的 1s 内再次击中砖块
- **THEN** combo 计数 +1，获得 100 + combo × 50 分

#### Scenario: combo 中断

- **WHEN** 用户在上次击中 1s 后再次击中砖块
- **THEN** combo 重置为 0，获得 100 分
