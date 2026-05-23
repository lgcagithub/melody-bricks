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
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.key);
      if (e.key === ' ') { e.preventDefault(); this._launch = true; }
      if (e.key === 'p' || e.key === 'P') { this._pause = true; }
      if (e.key === 'm' || e.key === 'M') { this._toggleMute = true; }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key));

    canvas.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseActive = true;
    });
    canvas.addEventListener('click', () => { this._launch = true; });

    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this._isTouchDevice = true;
      const touch = e.touches[0];
      if (touch) { this.touchX = touch.clientX; }
      this.touchActive = true;
      this._launch = true;
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const touchMove = e.touches[0];
      if (touchMove) { this.touchX = touchMove.clientX; }
    }, { passive: false });
    canvas.addEventListener('touchend', () => { this.touchActive = false; });
  }

  get isTouchDevice(): boolean { return this._isTouchDevice; }

  private getNormalizedX(): number {
    const rect = this.canvas.getBoundingClientRect();
    if (this.touchActive) { return this.touchX / rect.width; }
    if (this.mouseActive) { return this.mouseX / rect.width; }
    return 0.5;
  }

  private getPaddleX(): number {
    return this.getNormalizedX() * WORLD_W;
  }

  snapshot(dt: number): InputSnapshot {
    let paddleX = this.getPaddleX();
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
    this._launch = false;
    this._pause = false;
    this._toggleMute = false;
    return snapshot;
  }
}
