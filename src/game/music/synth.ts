/** A small synthesizer. Sounds are mono samples around -1 to 1. The radio plays these, and scripts/sounds.ts writes the effects with them. */
export const RATE = 22050;
export type Sound = Float32Array;

const TAU = Math.PI * 2;

export function silence(seconds: number): Sound {
  return new Float32Array(Math.round(seconds * RATE));
}

let seed = 1;
/** Repeatable, so running the script twice gives the same files. */
export function random(): number {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
}
export const reseed = (value: number): void => { seed = value; };
export const between = (low: number, high: number): number => low + random() * (high - low);

export function paint(seconds: number, wave: (t: number) => number): Sound {
  const out = silence(seconds);
  for (let i = 0; i < out.length; i++) out[i] = wave(i / RATE);
  return out;
}

/** A tone whose pitch may move. Harmonics are given as loudness of the 1st, 2nd, 3rd... partial. */
export function tone(seconds: number, pitch: number | ((t: number) => number), harmonics: number[] = [1]): Sound {
  let phase = 0;
  return paint(seconds, (t) => {
    phase += (typeof pitch === 'number' ? pitch : pitch(t)) / RATE;
    let sum = 0;
    for (let h = 0; h < harmonics.length; h++) sum += harmonics[h] * Math.sin(TAU * phase * (h + 1));
    return sum;
  });
}

/** A buzzing voice-like source, rich enough for formants to carve. */
export function buzz(seconds: number, pitch: (t: number) => number): Sound {
  return tone(seconds, pitch, Array.from({ length: 24 }, (_, h) => 1 / (h + 1)));
}

export function noise(seconds: number): Sound {
  return paint(seconds, () => random() * 2 - 1);
}

type Shape = 'low' | 'high' | 'band';

/** A two-pole filter. The frequency may move over time. */
export function filter(sound: Sound, shape: Shape, frequency: number | ((t: number) => number), q = 0.8): Sound {
  const out = new Float32Array(sound.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  let [b0, b1, b2, a1, a2] = [0, 0, 0, 0, 0];
  for (let i = 0; i < sound.length; i++) {
    if (i % 32 === 0) {
      const hz = Math.min(RATE * 0.45, typeof frequency === 'number' ? frequency : frequency(i / RATE));
      const w = TAU * hz / RATE;
      const alpha = Math.sin(w) / (2 * q);
      const cos = Math.cos(w);
      const a0 = 1 + alpha;
      const edge = shape === 'low' ? 1 - cos : 1 + cos;
      [b0, b1, b2] = shape === 'band' ? [alpha / a0, 0, -alpha / a0] : [edge / 2 / a0, (shape === 'low' ? edge : -edge) / a0, edge / 2 / a0];
      [a1, a2] = [-2 * cos / a0, (1 - alpha) / a0];
    }
    const x = sound[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    out[i] = y;
  }
  return out;
}

export function shape(sound: Sound, loudness: (t: number) => number): Sound {
  return sound.map((value, i) => value * loudness(i / RATE));
}

/** Quick rise, then a natural fall. `fall` is the time to drop to about a third. */
export function strike(sound: Sound, fall: number, rise = 0.002): Sound {
  return shape(sound, (t) => Math.min(1, t / rise) * Math.exp(-Math.max(0, t - rise) / fall));
}

export function mix(seconds: number, parts: [at: number, sound: Sound, gain?: number][]): Sound {
  const out = silence(seconds);
  for (const [at, sound, gain = 1] of parts) {
    const start = Math.round(at * RATE);
    for (let i = 0; i < sound.length && start + i < out.length; i++) if (start + i >= 0) out[start + i] += sound[i] * gain;
  }
  return out;
}

/** Struck metal, wood or glass: a set of ringing modes. */
export function modes(seconds: number, partials: [hz: number, loud: number, fall: number][]): Sound {
  return mix(seconds, partials.map(([hz, loud, fall]) => [0, strike(tone(seconds, hz), fall), loud]));
}

/** A plucked string, after Karplus and Strong. */
export function pluck(seconds: number, hz: number, { damping = 0.996, bright = 0.5 } = {}): Sound {
  const size = Math.max(2, Math.round(RATE / hz));
  const line = Float32Array.from({ length: size }, () => random() * 2 - 1);
  const middle = line.reduce((sum, value) => sum + value, 0) / size;
  for (let i = 0; i < size; i++) line[i] -= middle;
  let last = 0;
  const out = silence(seconds);
  for (let i = 0; i < out.length; i++) {
    const at = i % size;
    const value = line[at];
    out[i] = value;
    last = damping * (bright * value + (1 - bright) * line[(at + 1) % size]);
    line[at] = last;
  }
  return out;
}

/** A small tiled room, or a big one. */
export function room(sound: Sound, amount = 0.25, size = 1): Sound {
  const out = Float32Array.from(sound);
  for (const [delay, feedback] of [[0.0297, 0.72], [0.0371, 0.7], [0.0411, 0.68], [0.0437, 0.66]]) {
    const step = Math.round(delay * size * RATE);
    const line = new Float32Array(sound.length);
    for (let i = 0; i < sound.length; i++) {
      line[i] = sound[i] + (i >= step ? line[i - step] * feedback : 0);
      if (i >= step) out[i] += line[i - step] * amount / 4;
    }
  }
  return out;
}

/** Folds the tail into the beginning, so the end runs on into the start without a click. */
export function loop(sound: Sound, seam = 0.6): Sound {
  const n = Math.round(seam * RATE);
  const out = sound.slice(0, sound.length - n);
  for (let i = 0; i < n; i++) {
    const share = i / n;
    out[i] = sound[i] * Math.sqrt(share) + sound[sound.length - n + i] * Math.sqrt(1 - share);
  }
  return out;
}
