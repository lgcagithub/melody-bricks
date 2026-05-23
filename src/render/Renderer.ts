import type { Ball, Brick, Paddle, Particle, FloatingText, GameState } from '../types';
import { WORLD_W, WORLD_H } from '../config';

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
    ctx.setTransform(1, 0, 0, 1, 0, 0);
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
        const hue = brick.col * 30;
        const lightness = brick.hp === 1 ? 55 : 35;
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
    const y = isTouchDevice ? paddle.y - 50 : paddle.y;
    this.ctx.fillStyle = '#eee';
    const r = paddle.height / 2;
    this.ctx.beginPath();
    this.ctx.moveTo(paddle.x - paddle.width / 2 + r, y - r);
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

    ctx.textAlign = 'right';
    ctx.fillText(`分数: ${state.score}`, WORLD_W - 20, 30);
    ctx.fillText(`关卡: ${state.level}`, WORLD_W - 20, 52);

    ctx.textAlign = 'left';
    ctx.font = '20px sans-serif';
    let hearts = '';
    for (let i = 0; i < state.lives; i++) hearts += '❤';
    ctx.fillText(hearts, 20, WORLD_H - 20);

    ctx.textAlign = 'right';
    ctx.font = '12px monospace';
    ctx.fillStyle = '#666';
    const muteIcon = state.muted ? '\u{1F507}' : '\u{1F50A}';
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

  draw(state: GameState, isTouchDevice: boolean) {
    this.clear();
    this.beginDraw();
    this.drawBricks(state.bricks);
    this.drawParticles(state.particles);
    this.drawBall(state.ball);
    this.drawPaddle(state.paddle, isTouchDevice);
    this.drawFloatingTexts(state.floatingTexts);
    this.drawUI(state);

    // Mobile portrait warning
    if (isTouchDevice && window.innerWidth < window.innerHeight) {
      this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
      this.ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      this.ctx.fillStyle = '#aaa';
      this.ctx.font = '14px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('旋转设备以获得最佳体验', WORLD_W / 2, WORLD_H / 2);
      this.ctx.textAlign = 'left';
    }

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
