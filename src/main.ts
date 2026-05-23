import { Game } from './game/Game';
import { Renderer } from './render/Renderer';
import { InputManager } from './input/InputManager';
import { AudioEngine } from './audio/AudioEngine';

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
if (!canvas) throw new Error('Canvas element #gameCanvas not found');

const renderer = new Renderer(canvas);
const input = new InputManager(canvas);
const audio = new AudioEngine();
const game = new Game(input, renderer, audio);

audio.init();

function mainLoop(timestamp: number) {
  game.loop(timestamp);
  renderer.draw(game.state, input.isTouchDevice);
  requestAnimationFrame(mainLoop);
}

requestAnimationFrame(mainLoop);
