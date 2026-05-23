import type { CollisionEvent } from '../types';
import type { InputManager } from '../input/InputManager';

import type { AudioEngine } from '../audio/AudioEngine';
import { checkBrickCollision, checkPaddleCollision, checkWallCollision, reflectVelocity, paddleReflect, countAliveBricks, getCollisionFace } from './Physics';
import { calculateScore, shouldResetCombo } from './Scoring';
import { generateLevel, getLevelParams } from '../level/LevelGenerator';
import { makeNoteName } from '../audio/Notes';
import {
  WORLD_W, WORLD_H, BALL_RADIUS, BALL_INITIAL_SPEED,
  V_MAX, PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_Y,
  PADDLE_HISTORY_MS, INITIAL_LIVES, MAX_PARTICLES,
  PARTICLE_COUNT_MIN, PARTICLE_COUNT_MAX,
  PARTICLE_LIFE_MIN, PARTICLE_LIFE_MAX,
} from '../config';

export class Game {
  state!: import('../types').GameState;
  private lastTime = 0;
  private levelTransitionTimer = 0;
  private speedMultiplier = 1.0;

  constructor(
    private input: InputManager,
    private audio: AudioEngine,
  ) {
    this.resetGame();
  }

  private resetGame() {
    this.state = {
      ball: { x: WORLD_W / 2, y: PADDLE_Y - BALL_RADIUS - PADDLE_HEIGHT / 2, vx: 0, vy: 0, radius: BALL_RADIUS },
      paddle: { x: WORLD_W / 2, y: PADDLE_Y, width: PADDLE_WIDTH, height: PADDLE_HEIGHT, vx: 0, history: [] },
      bricks: [],
      particles: [],
      floatingTexts: [],
      score: 0,
      combo: 0,
      lastHitTime: 0,
      lives: INITIAL_LIVES,
      level: 1,
      status: 'idle',
      muted: false,
      volume: 0.8,
    };
    this.state.bricks = generateLevel(this.state.level);
    this.speedMultiplier = getLevelParams(this.state.level).speedMultiplier;
    this.lastTime = performance.now();
  }

  private launchBall() {
    const angle = (Math.random() - 0.5) * Math.PI / 3 + Math.PI / 2;
    const speed = BALL_INITIAL_SPEED * this.speedMultiplier;
    this.state.ball.vx = Math.cos(angle) * speed;
    this.state.ball.vy = -Math.abs(Math.sin(angle) * speed);
  }

  private resetBall() {
    const s = this.state;
    s.ball.x = s.paddle.x;
    s.ball.y = PADDLE_Y - BALL_RADIUS - PADDLE_HEIGHT / 2;
    s.ball.vx = 0;
    s.ball.vy = 0;
    s.combo = 0;
    s.status = 'idle';
  }

  private spawnFloatingText(text: string, x: number, y: number) {
    this.state.floatingTexts.push({ text, x, y, life: 1.0 });
  }

  private spawnComboText(combo: number) {
    if (combo > 1) {
      this.spawnFloatingText(`x${combo}`, WORLD_W / 2, WORLD_H * 0.3);
    }
  }

  private clampSpeed() {
    const ball = this.state.ball;
    const speed = Math.sqrt(ball.vx ** 2 + ball.vy ** 2);
    if (speed > V_MAX) {
      const ratio = V_MAX / speed;
      ball.vx *= ratio;
      ball.vy *= ratio;
    }
  }

  loop(timestamp: number) {
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;

    const s = this.state;
    const snapshot = this.input.snapshot(dt);

    if (snapshot.toggleMute) {
      this.audio.toggleMute();
      s.muted = !s.muted;
    }

    if (s.status === 'idle') {
      this.updatePaddle(snapshot.paddleTargetX, dt);
      if (snapshot.launch) {
        this.audio.start();
        this.launchBall();
        s.status = 'playing';
      }
    } else if (s.status === 'playing') {
      if (snapshot.pause) { s.status = 'paused'; return; }

      this.updatePaddle(snapshot.paddleTargetX, dt);

      s.ball.x += s.ball.vx * dt;
      s.ball.y += s.ball.vy * dt;

      const wallEvent = checkWallCollision(s.ball, WORLD_W, WORLD_H);
      if (wallEvent) {
        const wallBallBottom = wallEvent.point.y + BALL_RADIUS;
        if (wallBallBottom >= WORLD_H) {
          s.lives--;
          if (s.lives <= 0) {
            s.status = 'game_over';
          } else {
            this.resetBall();
          }
        } else {
          this.resolveWall(wallEvent);
        }
      }

      if (s.ball.vy > 0) {
        const paddleEvent = checkPaddleCollision(s.ball, s.paddle);
        if (paddleEvent) {
          this.resolvePaddle(paddleEvent);
        }
      }

      const brickEvent = this.findBrickCollision();
      if (brickEvent) {
        const brick = s.bricks[brickEvent.brick!.row]![brickEvent.brick!.col]!;
        const hue = brick.col * 30;
        brickEvent.brick!.color = `hsl(${hue}, 70%, ${brick.hp <= 1 ? 55 : 35}%)`;
        this.resolveBrick(brickEvent);
      }

      this.clampSpeed();

      if (countAliveBricks(s.bricks) === 0) {
        s.status = 'level_complete';
        this.levelTransitionTimer = 1.5;
      }
    } else if (s.status === 'paused') {
      if (snapshot.pause || snapshot.launch) { s.status = 'playing'; }
    } else if (s.status === 'level_complete') {
      this.levelTransitionTimer -= dt;
      if (this.levelTransitionTimer <= 0) {
        s.level++;
        this.speedMultiplier = getLevelParams(s.level).speedMultiplier;
        s.bricks = generateLevel(s.level);
        this.resetBall();
        s.status = 'playing';
      }
    } else if (s.status === 'game_over') {
      if (snapshot.launch) {
        this.resetGame();
      }
    }

    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
  }

  private updatePaddle(targetX: number, dt: number) {
    const p = this.state.paddle;
    const prevX = p.x;
    p.x += (targetX - p.x) * Math.min(15 * dt, 1);
    p.x = Math.max(p.width / 2, Math.min(WORLD_W - p.width / 2, p.x));
    p.vx = (p.x - prevX) / Math.max(dt, 0.001);
    p.history.push(p.x - prevX);
    const maxFrames = Math.ceil(PADDLE_HISTORY_MS / 1000 * 60);
    while (p.history.length > maxFrames) p.history.shift();
  }

  private resolveWall(event: CollisionEvent) {
    const ball = this.state.ball;
    if (ball.x - ball.radius <= 0 || ball.x + ball.radius >= WORLD_W) {
      ball.vx = -ball.vx;
    } else {
      ball.vy = -ball.vy;
    }
    ball.x = Math.max(ball.radius, Math.min(WORLD_W - ball.radius, ball.x));
    ball.y = Math.max(ball.radius, Math.min(WORLD_H - ball.radius, ball.y));
    this.audio.onCollision(event);
  }

  private resolvePaddle(event: CollisionEvent) {
    const ball = this.state.ball;
    const [vx, vy] = paddleReflect(ball.vx, ball.vy, event.paddle!.vx);
    ball.vx = vx;
    ball.vy = vy;
    ball.y = this.state.paddle.y - PADDLE_HEIGHT / 2 - ball.radius - 1;
    this.audio.onCollision(event);
  }

  private findBrickCollision(): CollisionEvent | null {
    let closest: CollisionEvent | null = null;
    let minDist = Infinity;

    for (const row of this.state.bricks) {
      for (const brick of row) {
        const event = checkBrickCollision(this.state.ball, brick);
        if (event) {
          const dx = this.state.ball.x - (brick.x + brick.w / 2);
          const dy = this.state.ball.y - (brick.y + brick.h / 2);
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < minDist) { minDist = dist; closest = event; }
        }
      }
    }
    return closest;
  }

  private resolveBrick(event: CollisionEvent) {
    const s = this.state;
    const brick = s.bricks[event.brick!.row]![event.brick!.col]!;
    brick.hp--;

    const brickBox = { x: brick.x, y: brick.y, w: brick.w, h: brick.h };
    const face = getCollisionFace(s.ball, brickBox, s.ball.radius);
    const [vx, vy] = reflectVelocity(s.ball.vx, s.ball.vy, face);
    s.ball.vx = vx;
    s.ball.vy = vy;

    if (brick.hp <= 0) {
      brick.alive = false;
      event.brick!.destroyed = true;

      // Generate particles
      const count = PARTICLE_COUNT_MIN + Math.floor(Math.random() * (PARTICLE_COUNT_MAX - PARTICLE_COUNT_MIN));
      const hue = brick.col * 30;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 80 + Math.random() * 250;
        const life = PARTICLE_LIFE_MIN + Math.random() * (PARTICLE_LIFE_MAX - PARTICLE_LIFE_MIN);
        s.particles.push({
          x: brick.x + brick.w / 2,
          y: brick.y + brick.h / 2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 100,
          life,
          maxLife: life,
          color: `hsl(${hue}, 70%, ${45 + Math.random() * 20}%)`,
          size: 3 + Math.random() * 5,
        });
      }
    }

    const now = performance.now();
    if (shouldResetCombo(s.lastHitTime, now)) s.combo = 0;
    s.combo++;
    s.lastHitTime = now;
    s.score += calculateScore(s.combo);
    this.spawnComboText(s.combo);

    const noteName = makeNoteName(event.brick!.col, event.ballSpeed, V_MAX);
    this.spawnFloatingText(noteName, WORLD_W * 0.1, WORLD_H * 0.15);

    this.audio.onCollision(event);
  }

  private updateParticles(dt: number) {
    const particles = this.state.particles;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]!;
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += 400 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    while (particles.length > MAX_PARTICLES) particles.shift();
  }

  private updateFloatingTexts(dt: number) {
    const texts = this.state.floatingTexts;
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i]!;
      t.life -= dt;
      if (t.life <= 0) { texts.splice(i, 1); continue; }
      t.y -= 30 * dt;
    }
  }
}
