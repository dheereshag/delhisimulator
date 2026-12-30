import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

/** Players come from everywhere. Words that never entered English, and what to write instead. */
const LOCAL_WORDS: Record<string, string> = {
  mausam: 'weather', maidan: 'cricket ground', mohalla: 'neighbourhood', gali: 'lane', galli: 'lane', gully: 'street', akhada: 'wrestling pit',
  bagh: 'garden', chowki: 'police post', tapri: 'tea stall', dhaba: 'roadside diner', dukaan: 'shop', haveli: 'mansion', chaupal: 'village square',
  khau: 'food', udyan: 'park', mandi: 'farm market', kirana: 'grocery', sabzi: 'vegetables', ghar: 'home', makaan: 'house', charpai: 'string cot',
  gurudwara: 'Sikh temple', mandir: 'temple', masjid: 'mosque', gurpurab: 'the Guru’s birthday', lohri: 'Bonfire Night', rakhi: 'Sisters’ Day',
  'raksha bandhan': 'Sisters’ Day', langar: 'free community kitchen', prasad: 'temple sweet', seva: 'volunteering',
  bhaiya: 'brother, or a name', bhai: 'brother, or a name', beta: 'son, or a name', yaar: 'friend', ji: 'Sir, Mr, or nothing', sahab: 'sir', saab: 'sir',
  maa: 'Mum', didi: 'sister, or a name', dadi: 'grandma', nani: 'grandma', tau: 'uncle', chacha: 'uncle', masterji: 'master', ustad: 'master', pehelwan: 'wrestler', 'log kya': 'plain English',
  arre: 'hey', arrey: 'hey', oye: 'hey', accha: 'right', acha: 'right', haan: 'yes', nahi: 'no', hai: 'plain English', toh: 'plain English', chalo: 'let’s go', jaldi: 'hurry',
  jugaad: 'a clever fix', challan: 'fine, or ticket', jhanjhat: 'trouble', naam: 'respect', shaadi: 'wedding', baraat: 'wedding procession', banne: 'plain English',
  bhk: 'bedroom flat', lakh: 'hundred thousand', lakhs: 'write the number', crore: 'write the number', emi: 'instalment', emis: 'instalments',
  razai: 'quilt', razais: 'quilts', kadha: 'ginger brew', nimbu: 'lemon', paani: 'water', pani: 'water', puri: 'puff', garam: 'hot', meetha: 'sweet', saada: 'plain', sookhi: 'dry', teekha: 'spicy',
  chhata: 'umbrella', topi: 'cap', sherwani: 'wedding coat', matka: 'clay pot', kulhad: 'clay cup', sewaiyan: 'sweet noodles',
  golgappa: 'pani puri', golgappas: 'pani puri', bhatura: 'fried bread', bhature: 'fried bread', chole: 'spicy chickpeas', papdi: 'crisps',
  jalebi: 'syrup spiral', jalebis: 'syrup spirals', laddoo: 'sweet', laddoos: 'sweets', laddu: 'sweet', mithai: 'sweets', chaat: 'street snacks', paan: 'betel leaf',
  dhol: 'drum', manjha: 'kite string', dheel: 'release', khainch: 'pull', geet: 'song', diya: 'lamp', diyas: 'lamps', gulal: 'colour powder',
};

const lookup = new RegExp(`(?<![\\p{L}])(${Object.keys(LOCAL_WORDS).join('|')})(?![\\p{L}])`, 'giu');
const STRINGS = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;

const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true, recursive: true })
  .filter(entry => entry.isFile() && /\.(ts|ink)$/.test(entry.name) && !entry.name.endsWith('.test.ts'))
  .map(entry => join(entry.parentPath, entry.name));

/** Ids and lists of ids are lower case, and what the player reads has a capital somewhere. */
function shown(line: string, ink: boolean): string[] {
  if (/^\s*(\/\/|\*|\/\*)/.test(line)) return [];
  if (ink) return /^(===|->)/.test(line) ? [] : [line];
  return [...line.matchAll(STRINGS)].map(([, a, b, c]) => (a ?? b ?? c).replace(/\$\{[^}]*\}/g, ' ')).filter(text => /\p{Lu}/u.test(text));
}

function localWords(file: string): string[] {
  return readFileSync(file, 'utf8').split('\n').flatMap((line, i) => shown(line, file.endsWith('.ink')).flatMap(text =>
    [...text.matchAll(lookup)].map(([word]) => `${file}:${i + 1} "${word}" → ${LOCAL_WORDS[word.toLowerCase()]}`)));
}

test('everything the player reads is in English that travels', () => {
  const found = sources('src').flatMap(localWords);
  assert.equal(found.length, 0, `Write these for players who have never been to India (fix the lines in files you own, see Voice in docs/expansion.md):\n${found.join('\n')}\n`);
});
