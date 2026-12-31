import { RATE, type Sound } from '../../src/game/music/synth.ts';

export function wav(sound: Sound, peak = 0.85): Buffer {
  let loudest = 1e-9;
  for (const value of sound) loudest = Math.max(loudest, Math.abs(value));
  const bytes = Buffer.alloc(44 + sound.length * 2);
  bytes.write('RIFF', 0);
  bytes.writeUInt32LE(36 + sound.length * 2, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(RATE, 24);
  bytes.writeUInt32LE(RATE * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(sound.length * 2, 40);
  sound.forEach((value, i) => bytes.writeInt16LE(Math.round(value / loudest * peak * 32767), 44 + i * 2));
  return bytes;
}
