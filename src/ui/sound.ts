// Short synthesised sounds, so there are no audio files to load. The mute choice is kept outside the game save.
import { signal } from '@preact/signals';
import type { Action } from '../core/actions';

const MUTE_KEY = 'bioreactor.muted';
const VOLUME = 0.16;

export const muted = signal(readMuted());

let audio: AudioContext | undefined;
let output: GainNode | undefined;

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function toggleMute() {
  muted.value = !muted.value;
  try {
    localStorage.setItem(MUTE_KEY, muted.value ? '1' : '0');
  } catch {
    // Storage is blocked: the choice lasts until the page closes.
  }
}

/** Browsers only allow sound after a finished tap or a key press; phones can also pause it later. */
export function setUpSound() {
  const wake = () => {
    if (muted.peek() || typeof AudioContext === 'undefined') return;
    if (!audio) {
      audio = new AudioContext();
      output = audio.createGain();
      output.gain.value = VOLUME;
      output.connect(audio.destination);
    }
    if (audio.state !== 'running') audio.resume().catch(() => {});
  };
  for (const type of ['pointerup', 'click', 'keydown']) window.addEventListener(type, wake, { passive: true });
}

type Note = { from: number; to?: number; at?: number; length: number; wave?: OscillatorType; level?: number };

function play(notes: Note[]) {
  if (muted.peek() || !audio || !output || audio.state !== 'running') return;
  for (const { from, to = from, at = 0, length, wave = 'sine', level = 1 } of notes) {
    const start = audio.currentTime + at;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = wave;
    tone.frequency.setValueAtTime(from, start);
    tone.frequency.exponentialRampToValueAtTime(to, start + length);
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(level, start + 0.006);
    volume.gain.exponentialRampToValueAtTime(0.001, start + length);
    tone.connect(volume).connect(output);
    tone.start(start);
    tone.stop(start + length);
  }
}

/** Slight pitch changes keep fast tapping from sounding like a machine. */
const vary = (hz: number) => hz * (0.88 + Math.random() * 0.24);
const run = (hz: number[], step: number, length: number): Note[] =>
  hz.map((from, i) => ({ from, at: i * step, length, wave: 'triangle' }));

const SOUNDS: Partial<Record<Action['type'], () => Note[]>> = {
  tapReactor: () => {
    const hz = vary(320);
    return [{ from: hz, to: hz * 2.1, length: 0.09 }];
  },
  tapPetri: () => {
    const hz = vary(980);
    return [{ from: hz, to: hz * 0.7, length: 0.05, wave: 'triangle', level: 0.7 }];
  },
  buyUpgrade: () => run([440, 660], 0.06, 0.1),
  hire: () => run([392, 523], 0.07, 0.12),
  selectProduct: () => [{ from: 520, to: 620, length: 0.07 }],
  unlockProduct: () => run([523, 659, 784], 0.08, 0.18),
  studyChassis: () => run([392, 523, 659, 1047], 0.09, 0.24),
  freeze: () => run([1568, 1319, 1047, 784, 523], 0.11, 0.5),
};

export function playFor(action: Action) {
  const notes = SOUNDS[action.type]?.();
  if (notes) play(notes);
}
