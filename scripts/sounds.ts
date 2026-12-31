/**
 * Synthesizes the effects and background loops listed in src/game/audio.ts into public/sounds.
 *
 *   node scripts/sounds.ts           writes the ones that are missing
 *   node scripts/sounds.ts all       writes every one again
 *   node scripts/sounds.ts coin rain writes only these
 */
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beds } from './sound/beds.ts';
import { cues } from './sound/cues.ts';
import { reseed } from '../src/game/music/synth.ts';
import { wav } from './sound/wav.ts';

const wanted = process.argv.slice(2);
const folder = fileURLToPath(new URL('../public/sounds/', import.meta.url));

function write(name: string, file: string, make: () => Float32Array): void {
  const path = folder + file + '.wav';
  if (wanted.length ? !wanted.includes(name) && wanted[0] !== 'all' : existsSync(path)) return;
  reseed([...name].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7));
  const bytes = wav(make());
  writeFileSync(path, bytes);
  console.log(file.padEnd(16), (bytes.length / 1024).toFixed(0).padStart(4), 'kB');
}

for (const [name, make] of Object.entries(cues)) write(name, name, make);
for (const [name, make] of Object.entries(beds)) write(name, 'bed-' + name, make);
