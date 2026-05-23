## Purpose

音源引擎：Tone.js 封装、钢琴采样加载与触发、音符映射、打击乐触发、音量控制。

## Requirements

### Requirement: 钢琴采样加载

系统 SHALL 使用 Tone.js `Sampler` 加载 12 个钢琴采样（C4-B4），其余八度通过 `playbackRate` 变速实现，加载失败时降级到 `Tone.PolySynth` 合成器。

#### Scenario: 采样加载降级

- **WHEN** AudioEngine 初始化且采样加载失败
- **THEN** 自动降级到 PolySynth 合成器，游戏可正常游玩

### Requirement: 音符触发

系统 SHALL 在球击中砖块时，根据砖块所在列（0-11）确定音名（C-B），根据球速确定八度（2-6），组合成完整音符名（如 "C4"、"F#3"）并调用 `sampler.triggerAttack()` 触发。

#### Scenario: 击中第 0 列砖块，球速在 oct4 区间

- **WHEN** 球以 50% v_max 的速度击中第 0 列砖块
- **THEN** 触发音符 "C4" 的采样播放

#### Scenario: 击中第 6 列砖块，球速在 oct5 区间

- **WHEN** 球以 70% v_max 的速度击中第 6 列砖块
- **THEN** 触发音符 "F#5" 的采样播放

### Requirement: 列到音名的映射

系统 SHALL 将砖块列索引 0-11 分别映射到半音阶：C、C#、D、D#、E、F、F#、G、G#、A、A#、B。

#### Scenario: 列索引到音名

- **WHEN** 查询列 3 的音名
- **THEN** 返回 "D#"
- **WHEN** 查询列 9 的音名
- **THEN** 返回 "A"

### Requirement: 速度到八度的映射

系统 SHALL 将球速等分线性映射到 5 个八度区间：[0, 0.2)v_max → oct2, [0.2, 0.4) → oct3, [0.4, 0.6) → oct4, [0.6, 0.8) → oct5, [0.8, 1.0] → oct6。

#### Scenario: 低速映射到低八度

- **WHEN** 球速为 v_max 的 10%
- **THEN** 返回八度 2

#### Scenario: 极速映射到高八度

- **WHEN** 球速为 v_max 的 95%
- **THEN** 返回八度 6

### Requirement: 打击乐触发

系统 SHALL 在球与滑板碰撞时，根据滑板移动状态触发打击乐：静止时触发底鼓（Kick），移动时触发镲片（Hi-hat）。

#### Scenario: 滑板静止时接球

- **WHEN** 球击中滑板且滑板在过去 100ms 内累积水平位移 < 2px
- **THEN** 触发底鼓采样播放

#### Scenario: 滑板移动时接球

- **WHEN** 球击中滑板且滑板在过去 100ms 内累积水平位移 ≥ 2px
- **THEN** 触发镲片采样播放

### Requirement: 复音数限制

系统 SHALL 将钢琴采样的最大同时发声数限制为 8，超过时最早的音被释放。

#### Scenario: 快速连续触发多个音符

- **WHEN** 已有 8 个音符正在播放时触发第 9 个音符
- **THEN** 最早触发的音符被释放，第 9 个音符正常播放

### Requirement: iOS AudioContext 解锁

系统 SHALL 在首次用户交互时调用 `Tone.start()` 或 `Tone.context.resume()` 解锁 AudioContext，确保 iOS/Safari 上音频可正常播放。

#### Scenario: 用户在 idle 状态点击开始

- **WHEN** 用户在 idle 状态下点击发球或按下空格键
- **THEN** 先调用 `Tone.start()` 解锁 AudioContext，再开始游戏

### Requirement: 全局音量控制

系统 SHALL 提供主音量控制（0-100%），支持静音/取消静音切换。

#### Scenario: 切换静音

- **WHEN** 用户点击静音按钮
- **THEN** 主音量设为 0，按钮显示静音图标，再次点击恢复原音量
