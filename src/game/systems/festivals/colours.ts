import type Phaser from 'phaser';
import { POWDER } from '../../art/festivals.ts';
import { patchFestivals } from '../../life/festivals.ts';
import type { Point, Spot } from '../world.ts';
import type { Act, Party, Standing } from './party.ts';
import { puff } from './sparks.ts';
import { FESTIVAL_ATLAS } from './show.ts';
import { Throws } from './throws.ts';

const TINTS = POWDER.map(color => parseInt(color.slice(1), 16));

export interface Player { who: string; name: string; x: number; y: number; yes: boolean; says: string }

/** Everybody on the ground this morning. Some of them have come to watch, and that is also coming. */
export const PLAYERS: readonly Player[] = [
  { who: 'student', name: 'A student', x: 552, y: 1300, yes: true, says: 'Finally somebody asks. Do it. Not the glasses. I am not wearing glasses. DO IT.' },
  { who: 'uncle', name: 'An old man in white', x: 536, y: 1344, yes: false, says: 'Not today. This shirt is from my wife. But I like to watch, and I like to be asked.' },
  { who: 'boy', name: 'A small pink boy', x: 604, y: 1362, yes: true, says: 'I am the king of this ground. You may colour the king.' },
  { who: 'salwarPink', name: 'A woman with a bucket', x: 690, y: 1340, yes: true, says: 'Yes, you may. And then I may.' },
  { who: 'coder', name: 'A man with a laptop', x: 744, y: 1308, yes: false, says: 'No, thank you. I am on call. The servers do not know that it is Holi.' },
  { who: 'patkaBoy', name: 'The peanut guard', x: 664, y: 1280, yes: true, says: 'Not on the head. Everywhere else is allowed.' },
  { who: 'sareeRed', name: 'Somebody’s aunt', x: 590, y: 1274, yes: true, says: 'I have not said yes since 1998. Yes.' },
  { who: 'hijab', name: 'A nurse', x: 740, y: 1346, yes: false, says: 'I am going to work. But put a little on my hand. There. Now the whole ward has Holi.' },
];

const MIDDLE: Point = { x: 632, y: 1315 };
/** How long a balloon is in the air, and how near it has to land. */
const FLIGHT = 1.15;
const WET = 15;
/** Once everybody is several colours, nobody asks any more, and nobody aims. Seconds. */
const FREE = { lasts: 15, every: 0.5, reload: 0.35 } as const;
/** Puddles of colour that are left lying about. */
const PUDDLES = 26;
/** Balloons that hit him do not hurt. They only stay for three days. */
const MARK = 0.09;
const LAUGHS = ['Direct hit. I am lilac now.', 'That was cold. It was warm on the inside, and cold on the outside.', 'In the ear. It is always the ear.', 'I am a wall that somebody has started to like.'];

interface Attack { target: Phaser.GameObjects.Image; at: Point }

/** A morning of balloons. He asks first, they say yes or no, and either answer is respected. */
export class Colours implements Act {
  private readonly throws: Throws;
  private readonly bubbles: Phaser.GameObjects.Image[];
  private readonly spots: Spot[];
  private readonly answers = new Map<string, 'yes' | 'no' | 'done'>();
  private readonly attacks: Attack[] = [];
  private readonly puddles: Phaser.GameObjects.Image[] = [];
  private next = 5;
  /** Seconds left of the last round. Null until it begins. */
  private wild: number | null = null;
  private hand = 0;
  private hits = 0;

  constructor(private readonly party: Party, private readonly crowd: readonly Standing[], private readonly done: (hits: number) => void) {
    this.throws = new Throws(party.world.scene);
    this.bubbles = crowd.map(({ x, y }) => party.world.scene.add.image(x, y - 26, FESTIVAL_ATLAS, 'says-ask:0').setOrigin(0.5, 1).setDepth(y + 30));
    this.spots = PLAYERS.map((player, i) => party.first({ id: 'festival-colour-' + i, at: { x: player.x, y: player.y + 4 }, radius: 24, speaker: player.name, prompt: () => this.promptFor(player), use: () => this.meet(player, i) }));
  }

  private promptFor({ name, who }: Player): string | null {
    const said = this.answers.get(who);
    if (said === 'done') return this.wild && this.hand <= 0 ? 'Throw one back' : null;
    return said === 'yes' ? 'Throw some colour' : said ? null : `Ask first: ${name}`;
  }

  private meet(player: Player, i: number): void {
    if (this.answers.has(player.who)) return this.colour(player, i);
    this.answers.set(player.who, player.yes ? 'yes' : 'no');
    this.bubbles[i].setFrame(player.yes ? 'says-yes:0' : 'says-no:0');
    this.party.world.speak(`"${player.says}"`, 3600);
    this.party.world.audio.cue('pop', { volume: 0.08, rate: player.yes ? 1.2 : 0.9 });
  }

  private colour(player: Player, i: number): void {
    const { world } = this.party;
    this.answers.set(player.who, 'done');
    this.bubbles[i].setVisible(false);
    this.hand = FREE.reload;
    const n = (i + (this.wild ? Math.floor(this.wild) : 0)) % TINTS.length;
    this.throws.send(`balloon:${n}`, { x: world.player.x, y: world.player.y - 14 }, { x: player.x, y: player.y - 12 }, () => {
      this.burst(player, n);
      this.crowd[i].tint = mix(TINTS[n]);
      this.crowd[i].jump = 1.4;
      this.next = Math.min(this.next, 0.7);
      if (this.left === 0 && this.wild === null) this.everybody();
    }, { lasts: 0.35, high: 10 });
    world.audio.cue('whoosh', { volume: 0.08 });
  }

  private get left(): number { return PLAYERS.filter(({ who, yes }) => yes && this.answers.get(who) !== 'done').length; }

  /** The rule was: ask first. Everybody who is still on the ground has been asked. */
  private everybody(): void {
    this.wild = FREE.lasts;
    this.next = 1.2;
    this.party.cheer();
    this.party.world.speak('Now everybody at everybody. I have three balloons and no plan.', 2800);
  }

  private burst({ x, y }: Point, n: number): void {
    this.party.show.scatter(...Array.from({ length: 60 }, () => puff(x, y - 10, TINTS[Math.random() < 0.75 ? n : (n + 2) % TINTS.length], 1.5)));
    this.puddles.push(this.party.put('splat', { x, y }, { flat: true, frame: n }));
    if (this.puddles.length > PUDDLES) this.party.remove(this.puddles.shift()!);
    this.party.world.audio.cue('splash', { volume: 0.1, rate: 1.2 });
  }

  // --- What comes back ---

  /** Only those who play throw, and a ring on the ground shows where it is going to land. */
  private attack(): void {
    const throwers = PLAYERS.filter(({ who }) => this.answers.get(who) === 'done');
    if (!throwers.length) return;
    const from = throwers[Math.floor(Math.random() * throwers.length)];
    const { player } = this.party.world;
    const wide = this.wild ? 26 : 0;
    const at = { x: player.x + (Math.random() - 0.5) * wide, y: player.y - 3 + (Math.random() - 0.5) * wide };
    const target = this.party.world.scene.add.image(at.x, at.y, FESTIVAL_ATLAS, 'target:0').setDepth(2.5);
    const attack = { target, at };
    this.attacks.push(attack);
    const n = Math.floor(Math.random() * TINTS.length);
    this.throws.send(`balloon:${n}`, { x: from.x, y: from.y - 18 }, at, () => this.land(attack, n), { lasts: FLIGHT, high: 46 });
  }

  private land(attack: Attack, n: number): void {
    const { player } = this.party.world;
    attack.target.destroy();
    this.attacks.splice(this.attacks.indexOf(attack), 1);
    this.burst(attack.at, n);
    if (Math.hypot(player.x - attack.at.x, player.y - 3 - attack.at.y) > WET) return;
    if (!this.wild || !this.party.world.state.speech) this.party.world.speak(LAUGHS[this.hits % LAUGHS.length], 2200);
    this.hits++;
    this.stain(MARK);
  }

  private stain(more: number): void {
    this.party.world.apply(state => patchFestivals(state, { stained: { day: state.day, share: Math.min(1, state.life.festivals.stained.share + more) } }));
  }

  update(dt: number): void {
    if (!this.party.within(MIDDLE, 280)) return this.party.end();
    this.throws.update(dt);
    for (const { target } of this.attacks) target.setAngle(target.angle + dt * 40);
    this.hand -= dt;
    if ((this.next -= dt) <= 0 && this.wild !== 0) {
      this.next = this.wild ? FREE.every * (0.6 + Math.random() * 0.8) : 1.5 + Math.random() * 1.3;
      this.attack();
    }
    if (this.wild) this.wild = Math.max(0, this.wild - dt);
    this.tell();
    if (this.wild !== 0 || this.throws.busy) return;
    this.party.end();
    this.done(this.hits);
  }

  private tell(): void {
    const [title, detail, progress] = this.wild === null
      ? ['Ask first, then colour', 'Balloons land in the rings', 1 - this.left / PLAYERS.filter(({ yes }) => yes).length]
      : ['Everybody at everybody', 'Throw back, and keep moving', Math.round(this.wild / FREE.lasts * 40) / 40];
    this.party.track('festival-colours', { title, detail, progress, icon: 'fest-colour', order: 1 });
  }

  stop(): void {
    this.throws.clear();
    for (const { target } of this.attacks) target.destroy();
    for (const bubble of this.bubbles) bubble.destroy();
    for (const spot of this.spots) this.party.drop(spot);
    this.party.track('festival-colours', null);
  }
}

/** Strong enough to see, light enough to see somebody underneath. */
function mix(color: number): number {
  const part = (shift: number): number => Math.round(((color >> shift) & 255) * 0.6 + 255 * 0.4);
  return part(16) << 16 | part(8) << 8 | part(0);
}
