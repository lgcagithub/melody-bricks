## Purpose

输入处理：键盘/鼠标/触摸统一抽象、移动端适配。

## Requirements

### Requirement: 键盘输入

系统 SHALL 支持键盘控制：← 和 → 键（或 A/D 键）移动滑板，空格键发球或暂停/继续。

#### Scenario: 方向键移动滑板

- **WHEN** 用户按住 ← 键且游戏状态为 playing
- **THEN** 滑板每帧向左移动固定像素数，不超过左边界

#### Scenario: 松开方向键

- **WHEN** 用户松开 ← 或 → 键
- **THEN** 滑板停止移动

#### Scenario: 空格发球

- **WHEN** 游戏状态为 idle 且用户按下空格键
- **THEN** 球从滑板中央发射，状态切换为 playing

#### Scenario: 空格暂停

- **WHEN** 游戏状态为 playing 且用户按下空格键
- **THEN** 状态切换为 paused

#### Scenario: 空格继续

- **WHEN** 游戏状态为 paused 且用户按下空格键
- **THEN** 状态切换为 playing

### Requirement: 鼠标输入

系统 SHALL 支持鼠标控制：滑板跟随鼠标 X 坐标移动，点击左键发球。

#### Scenario: 鼠标移动滑板

- **WHEN** 用户在 Canvas 上移动鼠标且游戏状态为 playing
- **THEN** 滑板中心 X 坐标跟随鼠标 X 坐标，不超过左右边界

#### Scenario: 鼠标点击发球

- **WHEN** 游戏状态为 idle 且用户点击 Canvas
- **THEN** 球从滑板中央发射，状态切换为 playing

### Requirement: 触摸输入

系统 SHALL 支持移动端触摸控制：滑板跟随手指触摸 X 坐标移动（偏移一定距离以避免手指遮挡视野），点击 Canvas 发球。

#### Scenario: 触摸拖动滑板

- **WHEN** 用户在 Canvas 上拖动手指且游戏状态为 playing
- **THEN** 滑板中心 X 坐标跟随触摸 X 坐标，滑板渲染位置在触摸点上方偏移 40-60px 以避免手指遮挡

#### Scenario: 触摸点击发球

- **WHEN** 游戏状态为 idle 且用户点击 Canvas
- **THEN** 球从滑板中央发射，状态切换为 playing

### Requirement: 输入抽象层

系统 SHALL 提供统一的 InputManager 抽象层，将键盘、鼠标、触摸输入统一转换为标准化的输入状态：滑板目标 X 坐标（归一化到 [0, 1]）、发球触发标志。

#### Scenario: 多种输入设备同时使用

- **WHEN** 同时存在键盘和触摸输入
- **THEN** InputManager 以最近一次输入为准更新滑板目标位置

### Requirement: 移动端触摸偏移

系统 SHALL 在移动端（检测到触摸输入时）将滑板的视觉位置渲染在触摸点上方 40-60px 处，以解决手指遮挡滑板的问题。

#### Scenario: 移动端滑板偏移

- **WHEN** 检测到设备支持触摸输入且用户正在拖动
- **THEN** 滑板 Y 坐标比默认位置高 40-60px，滑板实际碰撞区域随之调整

### Requirement: 移动端横屏提示

系统 SHALL 在移动端竖屏状态时，Canvas 渲染为 16:9 横条，上下区域显示提示文字"旋转设备以获得最佳体验"。

#### Scenario: 竖屏提示

- **WHEN** 设备为移动端且窗口宽高比 < 1
- **THEN** 在 Canvas 上下留黑区域显示横屏旋转提示文字
