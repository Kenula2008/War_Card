/**
 * Sound effects made in the browser with the Web Audio API: no audio files
 * to download and no licences to worry about. Nothing plays until the player
 * has interacted with the page (browsers require that) or while muted.
 */

export type SoundName =
  'flip' | 'war' | 'winRound' | 'loseRound' | 'winGame' | 'loseGame' | 'click';

let context: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

export function setMuted(value: boolean): void {
  muted = value;
}

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (muted) return null;
  const AudioCtor =
    globalThis.AudioContext ??
    (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!context) {
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') void context.resume();
  return { ctx: context, out: master! };
}

/** A short tone with a quick attack and an exponential fade. */
function tone(
  frequency: number,
  start: number,
  duration: number,
  {
    type = 'sine',
    volume = 0.3,
    slideTo,
  }: { type?: OscillatorType; volume?: number; slideTo?: number } = {},
): void {
  const sound = audio();
  if (!sound) return;
  const { ctx, out } = sound;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

/** A burst of filtered noise: the "snap" of a card. */
function noise(start: number, duration: number, frequency: number, volume = 0.25): void {
  const sound = audio();
  if (!sound) return;
  const { ctx, out } = sound;
  const t = ctx.currentTime + start;
  const length = Math.ceil(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(out);
  source.start(t);
}

const SOUNDS: Record<SoundName, () => void> = {
  flip: () => noise(0, 0.09, 2600, 0.35),
  click: () => tone(880, 0, 0.05, { type: 'triangle', volume: 0.08 }),
  war: () => {
    // Two drum hits and a low brass-like swell.
    tone(110, 0, 0.35, { volume: 0.55, slideTo: 45 });
    noise(0, 0.12, 300, 0.4);
    tone(110, 0.18, 0.4, { volume: 0.55, slideTo: 45 });
    noise(0.18, 0.12, 300, 0.4);
    tone(146.8, 0.36, 0.7, { type: 'sawtooth', volume: 0.08 });
    tone(220, 0.36, 0.7, { type: 'sawtooth', volume: 0.06 });
  },
  winRound: () => {
    tone(660, 0, 0.12, { type: 'triangle', volume: 0.12 });
    tone(990, 0.07, 0.16, { type: 'triangle', volume: 0.1 });
  },
  loseRound: () => tone(300, 0, 0.18, { type: 'triangle', volume: 0.1, slideTo: 220 }),
  winGame: () => {
    [523.3, 659.3, 784, 1046.5].forEach((f, i) =>
      tone(f, i * 0.11, 0.5, { type: 'triangle', volume: 0.16 }),
    );
    tone(1568, 0.44, 0.9, { volume: 0.06 });
  },
  loseGame: () => {
    [392, 349.2, 311.1, 261.6].forEach((f, i) =>
      tone(f, i * 0.16, 0.45, { type: 'triangle', volume: 0.14 }),
    );
  },
};

export function play(name: SoundName): void {
  try {
    SOUNDS[name]();
  } catch {
    // Audio is a nice extra; never let it break the game.
  }
}
