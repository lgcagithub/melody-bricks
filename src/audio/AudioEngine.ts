import type { CollisionEvent } from '../types';

/**
 * v0.1 空壳 — 预留音频接口，v0.2 用 Tone.js 实现替换。
 * Game 通过此类调用音频，v0.1 中所有方法为空操作。
 */
export class AudioEngine {
  private _loaded = false;

  get loaded(): boolean { return this._loaded; }

  async init(): Promise<void> {
    this._loaded = true;
  }

  onCollision(_event: CollisionEvent): void {
    // v0.2: 砖块 → 钢琴音, 滑板 → 打击乐
  }

  setVolume(_volume: number): void {}

  toggleMute(): boolean { return false; }

  async start(): Promise<void> {}
}
