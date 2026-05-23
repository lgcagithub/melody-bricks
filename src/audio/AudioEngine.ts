import * as Tone from 'tone';
import type { CollisionEvent } from '../types';
import { makeNoteName } from './Notes';
import { V_MAX } from '../config';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export class AudioEngine {
  private sampler: Tone.Sampler | null = null;
  private kick: Tone.Player | null = null;
  private hat: Tone.Player | null = null;
  private synth: Tone.PolySynth | null = null;
  private _loaded = false;
  private _muted = false;
  private _volume = 0.8;

  get loaded(): boolean { return this._loaded; }

  async init(): Promise<void> {
    await Tone.start();

    try {
      const samples: Record<string, string> = {};
      for (let i = 0; i < 12; i++) {
        samples[`${NOTE_NAMES[i]}4`] = `samples/piano/${NOTE_NAMES[i]}4.mp3`;
      }

      this.sampler = new Tone.Sampler({
        urls: samples,
        baseUrl: '',
        onload: () => { this._loaded = true; },
        onerror: () => { console.warn('Piano samples failed, falling back to synth'); this.setupSynth(); },
      }).toDestination();

      this.kick = new Tone.Player({ url: 'samples/kick.mp3', onerror: () => {} }).toDestination();
      this.hat = new Tone.Player({ url: 'samples/hat.mp3', onerror: () => {} }).toDestination();
    } catch {
      this.setupSynth();
    }

    this.setVolume(this._volume);
  }

  private setupSynth() {
    this.synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.005, decay: 0.3, sustain: 0.1, release: 1.2 },
    }).toDestination();
    this.synth.volume.value = -10;
    this._loaded = true;
  }

  async start(): Promise<void> {
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }
  }

  onCollision(event: CollisionEvent): void {
    if (this._muted) return;

    if (event.type === 'brick' && event.brick) {
      this.playPianoNote(event.brick.col, event.ballSpeed);
    } else if (event.type === 'paddle' && event.paddle) {
      this.playPercussion(event.paddle.isMoving);
    }
  }

  private playPianoNote(col: number, speed: number) {
    const noteName = makeNoteName(col, speed, V_MAX);

    if (this.sampler && this._loaded) {
      const baseNote = NOTE_NAMES[col]!;
      const octave = parseInt(noteName.slice(-1));
      const baseOctave = 4;
      const rate = Math.pow(2, octave - baseOctave);

      try {
        this.sampler.triggerAttack(`${baseNote}${baseOctave}`, Tone.now(), rate);
      } catch {
        this.synth?.triggerAttackRelease(noteName, '16n');
      }
    } else if (this.synth) {
      this.synth.triggerAttackRelease(noteName, '16n');
    }
  }

  private playPercussion(isMoving: boolean) {
    if (isMoving) {
      if (this.hat && this.hat.loaded) this.hat.start(Tone.now());
    } else {
      if (this.kick && this.kick.loaded) this.kick.start(Tone.now());
    }
  }

  setVolume(volume: number): void {
    this._volume = Math.max(0, Math.min(1, volume));
    if (this.sampler) this.sampler.volume.value = Tone.gainToDb(this._volume);
    if (this.synth) this.synth.volume.value = Tone.gainToDb(this._volume) - 10;
  }

  toggleMute(): boolean {
    this._muted = !this._muted;
    Tone.Destination.mute = this._muted;
    return this._muted;
  }
}
