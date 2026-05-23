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

function mainLoop(timestamp: number) {
  game.loop(timestamp);
  renderer.draw(game.state, input.isTouchDevice);
  requestAnimationFrame(mainLoop);
}

requestAnimationFrame(mainLoop);

audio.init().then(() => {
  console.log('Audio ready');
}).catch((err) => {
  console.warn('Audio init failed', err);
});
