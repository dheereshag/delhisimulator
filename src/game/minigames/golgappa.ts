import Phaser from 'phaser';
import { inVest } from '../art/gym/regulars.ts';
import { clothesOf } from '../art/hero.ts';
import { APART, buttermilk, counter, GAUGE, gauges, glass, held, leaf, paintStreet, pots, slate, STEEL, watchers } from '../art/treats/cart.ts';
import { someone } from '../art/treats/cast.ts';
import { COUNTER, PLACES } from '../art/treats/eater.ts';
import { Pix, type Sprite } from '../art/pix.ts';
import { title } from '../art/landmarks/kit.ts';
import type { Tone } from '../bridge.ts';
import { figureOf } from '../life/body.ts';
import { daylight } from '../simulation.ts';
import { registerSprite } from '../textures.ts';
import { Minigame } from './base.ts';
import { Contest, FULL, POT_IDS, POTS, STILL, type Eater, type Moment, type Moves, type PotId } from './golgappa/contest.ts';
import { rivalAt, type Rival } from './golgappa/rivals.ts';
import { Sitting } from './golgappa/sitting.ts';
import { note } from '../art/gym/writing.ts';
import { canvas } from './gym/picture.ts';

export interface PuffStart {
  /** Whom he sits down beside. */
  tier: number;
  /** 0 to 100, from life. */
  heat: number;
}

const KEYS: Record<PotId, string> = { sweet: 'LEFT A', mint: 'DOWN S', chilli: 'RIGHT D' };
const DEPTH = { street: 0, crowd: 1, seller: 2, glass: 3, eater: 4, counter: 5, pot: 6, leaf: 7, hand: 8, spark: 9, slate: 10 } as const;
/** The ground they stand on, and the steel, up from the bottom of the screen. */
const FLOOR = -(STEEL - COUNTER);
const SELLER_FLOOR = FLOOR - 3;
const DRAWN = 1 / 30;
const COUNT = 0.75;
/** How long the score hangs there before the other one has something to say about it. */
const VERDICT = 1.8;
const crumb: Sprite = { w: 2, h: 2, draw: p => p.rect(0, 0, 2, 2, '#ffffff') };
const tear: Sprite = { w: 2, h: 4, draw: p => { p.rect(0, 0, 1, 1, '#e8fbff'); p.rect(0, 1, 2, 3, '#8fd4f4'); } };

/** Points going up from a mouth. */
const points: Sprite = {
  w: 24, h: 14, frames: 19, outline: true,
  draw: (p, n) => {
    p.rect(1, 5, 5, 2, '#ffe08a');
    p.rect(3, 3, 1, 6, '#ffe08a');
    title(p, n > 9 ? 16 : 12, 1, String(n), n > 3 ? '#ffd23f' : '#fff6e2');
  },
};

const blankEater = (): Eater => ({ hand: { doing: 'empty' }, fill: 0, soft: 0, big: false, plate: 0, heat: 0, frozen: 0, score: 0, eaten: 0 });

/** Sixty seconds at the water puff cart, elbow to elbow with somebody who does this every evening. */
export class PuffContest extends Minigame {
  private contest!: Contest;
  private rival!: Rival;
  private phase: 'ready' | 'count' | 'eating' | 'after' = 'ready';
  private wait = 0;
  private counted = 0;
  private frameIn = 0;
  private me!: Sitting;
  private them!: Sitting;
  private seller!: Sitting;
  private readonly serving = blankEater();
  private readonly held = new Set<PotId>();
  private moves: Moves = { ...STILL };
  private pots: Phaser.GameObjects.Image[] = [];
  private leaves!: { me: Phaser.GameObjects.Image; them: Phaser.GameObjects.Image };
  private shells!: { me: Phaser.GameObjects.Image; them: Phaser.GameObjects.Image };
  private gauge!: Phaser.GameObjects.Image;
  private glass!: Phaser.GameObjects.Image;
  private crowd!: Phaser.GameObjects.Image;
  private crumbs!: Phaser.GameObjects.Particles.ParticleEmitter;
  private drops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private tears!: Phaser.GameObjects.Particles.ParticleEmitter;
  private cheer = 0;
  private written = '';
  private told = '';
  private shout: { text: string; tone: Tone; until: number } = { text: '', tone: 'gold', until: 0 };
  private clock = 0;

  constructor() {
    super('golgappa');
  }

  protected begin(): void {
    const { tier, heat } = this.options as unknown as PuffStart;
    this.rival = rivalAt(tier);
    this.contest = new Contest({ rival: this.rival, heat, roll: Math.random });
    Object.assign(this, { phase: 'ready', wait: 0, counted: 0, frameIn: 0, cheer: 0, written: '', told: '', clock: 0, moves: { ...STILL }, shout: { text: '', tone: 'gold', until: 0 } });
    this.held.clear();
    this.register();
    this.paint();
    this.listen();
    this.say(this.rival.hello, 'them');
    this.audio.bed('crowd', 0.07);
  }

  protected score(): number {
    return this.contest?.me.score ?? 0;
  }

  // --- The street, the cart and three people ---

  private register(): void {
    const art: Record<string, Sprite> = { counter, glass, leaf, held, buttermilk, watchers, crumb, tear, points };
    for (const [key, sprite] of Object.entries(art)) registerSprite(this, 'puff-' + key, sprite);
    for (const [id, sprite] of Object.entries(gauges(FULL))) registerSprite(this, 'puff-gauge-' + id, sprite);
    for (const id of POT_IDS) registerSprite(this, 'puff-pot-' + id, pots[id]);
  }

  private put(key: string, x: number, y: number, depth: number, origin: readonly [number, number] = [0.5, 1]): Phaser.GameObjects.Image {
    return this.add.image(x, y, 'puff-' + key, 0).setOrigin(...origin).setDepth(depth);
  }

  private paint(): void {
    canvas(this, 'puff-street', paintStreet(daylight(this.state.minuteOfDay)));
    this.put('street', 0, 0, DEPTH.street);
    this.crowd = this.put('watchers', 0, -STEEL + 6, DEPTH.crowd);
    this.seller = new Sitting(this, 'puff-body-seller', someone('professor'), 0, 0, SELLER_FLOOR, DEPTH.seller);
    this.put('glass', 0, -STEEL + 5, DEPTH.glass);
    this.put('counter', 0, -STEEL, DEPTH.counter, [0.5, 0]);
    const figure = figureOf(this.state);
    const himself = inVest(figure);
    this.me = new Sitting(this, 'puff-body-me', { ...himself, kit: { ...himself.kit, top: clothesOf(figure).shirt, sleeve: figure.outfit === 'casual' ? 0.36 : 1 } }, 0.35, -APART, FLOOR, DEPTH.eater);
    this.them = new Sitting(this, 'puff-body-them', someone(this.rival.look), -0.35, APART, FLOOR, DEPTH.eater);
    this.pots = [this.me, this.them].flatMap(who => POT_IDS.map(id => this.put('pot-' + id, Math.round(who.at(PLACES[id]).x), -STEEL + 13, DEPTH.pot)));
    const bowl = (who: Sitting) => this.put('leaf', Math.round(who.at(PLACES.leaf).x), Math.round(who.at(PLACES.leaf).y) + 5, DEPTH.leaf);
    this.leaves = { me: bowl(this.me), them: bowl(this.them) };
    this.shells = { me: this.put('held', 0, 0, DEPTH.hand, [0.5, 0.7]), them: this.put('held', 0, 0, DEPTH.hand, [0.5, 0.7]) };
    this.gauge = this.put('gauge-mint', 0, 0, DEPTH.hand, [0.5, 1]).setVisible(false);
    this.glass = this.put('buttermilk', -APART - 46, -STEEL + 8, DEPTH.pot);
    this.sparks();
    this.aim();
    this.scale.on('resize', this.aim, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.aim, this);
      this.audio.quiet();
    });
  }

  private sparks(): void {
    this.crumbs = this.add.particles(0, 0, 'puff-crumb', { speedX: { min: -46, max: 46 }, speedY: { min: -60, max: 6 }, gravityY: 240, lifespan: 460, tint: [0xe8b45c, 0xc98a3a, 0xfbe2a0], emitting: false }).setDepth(DEPTH.spark);
    this.drops = this.add.particles(0, 0, 'puff-crumb', { speedX: { min: -60, max: 60 }, speedY: { min: -90, max: -10 }, gravityY: 300, lifespan: 560, emitting: false }).setDepth(DEPTH.spark);
    this.tears = this.add.particles(0, 0, 'puff-tear', { speedX: { min: -14, max: 14 }, speedY: { min: 4, max: 20 }, gravityY: 120, lifespan: 620, emitting: false }).setDepth(DEPTH.spark);
  }

  private aim(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(0x1a1b36).setRoundPixels(true).setScroll(-Math.round(width / 2), -height);
  }

  // --- Hands ---

  private listen(): void {
    for (const id of POT_IDS) for (const name of KEYS[id].split(' ')) {
      this.press(name, () => this.dip(id));
      this.input.keyboard!.on('keyup-' + name, () => this.held.delete(id));
    }
    this.press('UP W SPACE ENTER', () => this.bite());
    this.press('E', () => this.phase === 'eating' ? this.moves.drink = true : this.bite());
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.touch(pointer));
    this.input.on('pointerup', () => this.held.clear());
    const drop = (): void => this.held.clear();
    this.game.events.on(Phaser.Core.Events.BLUR, drop);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(Phaser.Core.Events.BLUR, drop));
  }

  private dip(id: PotId): void {
    if (this.contest.me.frozen > 0) this.moves.fan = true;
    else this.held.add(id);
  }

  private bite(): void {
    if (this.phase === 'ready') return this.count();
    if (this.phase === 'after') return this.leave();
    this.moves.bite = true;
  }

  private touch({ worldX, worldY }: Phaser.Input.Pointer): void {
    const near = (image: Phaser.GameObjects.Image, by: number): boolean => Math.abs(worldX - image.x) < image.width / 2 + by && worldY > image.y - image.height - by && worldY < image.y + by;
    const pot = this.pots.slice(0, POT_IDS.length).findIndex(image => near(image, 1));
    if (pot >= 0 && this.phase === 'eating') this.dip(POT_IDS[pot]);
    else if (near(this.glass, 4) && this.phase === 'eating') this.moves.drink = true;
    else if (this.contest.me.frozen > 0) this.moves.fan = true;
    else this.bite();
  }

  // --- One after another ---

  private count(): void {
    this.hush();
    [this.phase, this.wait, this.counted] = ['count', 0, 0];
  }

  private counting(dt: number): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.counted === 3) {
      this.phase = 'eating';
      this.audio.cue('bell', { volume: 0.12 });
      return this.call('Eat', 'gold', 0.8);
    }
    this.call(String(3 - this.counted++), 'info', COUNT);
    this.audio.cue('tick', { volume: 0.12 });
    this.wait = COUNT;
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.clock += dt;
    if (this.phase === 'count') this.counting(dt);
    if (this.phase === 'eating') this.eat(dt);
    if (this.phase === 'after' && (this.wait -= dt) <= 0) this.leave();
    this.animate(dt);
    this.tell();
  }

  private eat(dt: number): void {
    const { contest } = this;
    contest.step(dt, { ...this.moves, dip: [...this.held].at(-1) ?? null });
    this.moves = { ...STILL };
    for (const moment of contest.moments.splice(0)) this.react(moment.who, moment.what, moment.points);
    if (contest.over) this.stop();
  }

  private react(who: 'me' | 'them', what: Moment, points = 0): void {
    REACTIONS[what]?.(this, who, points);
  }

  // --- What each moment looks and sounds like ---

  bitten(who: 'me' | 'them', points: number, full: boolean): void {
    const sitting = this[who];
    sitting.bite();
    const { x, y } = sitting.at(PLACES.mouth);
    this.crumbs.explode(full ? 12 : 6, x, y);
    this.audio.cue('crunch', { volume: who === 'me' ? 0.16 : 0.045, rate: (full ? 0.95 : 1.2) + Math.random() * 0.15 });
    this.rise(points, x, y - 34);
    if (who === 'me' && full) this.cheer = 0.35;
  }

  private rise(points: number, x: number, y: number): void {
    const image = this.add.image(Math.round(x), Math.round(y), 'puff-points', Math.min(18, points)).setDepth(DEPTH.slate);
    this.tweens.add({ targets: image, y: image.y - 22, alpha: { from: 1, to: 0 }, duration: 780, ease: 'Quad.easeIn', onComplete: () => image.destroy() });
  }

  splash(who: 'me' | 'them', count: number): void {
    const { hand } = this.contest[who];
    const { x, y } = this[who].fingers;
    const pot = hand.doing === 'dipping' || hand.doing === 'ready' ? hand.pot : 'mint';
    this.drops.setParticleTint(parseInt(POTS[pot].color.slice(1), 16));
    this.drops.explode(count, x, y);
  }

  /** The Professor's arm, and a shell in the air. */
  serve(to: 'me' | 'them'): void {
    const { x, y } = this[to].at(PLACES.leaf);
    this.serving.hand = { doing: 'ready', pot: 'mint' };
    this.time.delayedCall(160, () => { this.serving.hand = { doing: 'empty' }; });
    const from = this.seller.at(PLACES.air);
    const shell = this.add.image(from.x, from.y, 'puff-held', 0).setDepth(DEPTH.hand);
    this.tweens.add({ targets: shell, x: Math.round(x), duration: 230, onComplete: () => shell.destroy() });
    this.tweens.add({ targets: shell, y: { from: from.y, to: y - 26 }, duration: 115, ease: 'Quad.easeOut', yoyo: true });
  }

  call(text: string, tone: Tone, seconds: number): void {
    this.shout = { text, tone, until: this.clock + seconds };
  }

  hit(size: number): void {
    this.cameras.main.shake(120, size);
  }

  clap(seconds: number): void {
    this.cheer = Math.max(this.cheer, seconds);
  }

  get sounds(): Minigame['audio'] {
    return this.audio;
  }

  // --- The end ---

  private stop(): void {
    const { me, them } = this.contest;
    const won = me.score > them.score;
    this.held.clear();
    [this.phase, this.wait] = ['after', 5.5];
    this.audio.cue('bell', { volume: 0.14, rate: 0.8 });
    this.audio.cue(won ? 'applause' : 'groan', { volume: 0.14 });
    this.cheer = won ? 5 : 0;
    this.call(won ? `${me.score} to ${them.score}. You win` : `${them.score} to ${me.score}`, won ? 'gold' : 'bad', VERDICT);
    this.time.delayedCall(VERDICT * 1000, () => this.say(won ? this.rival.lost : this.rival.won, 'them'));
  }

  private leave(): void {
    const { me, them, best } = this.contest;
    this.finish({ finished: true, won: me.score > them.score, score: me.score, extra: { eaten: me.eaten, theirs: them.score, streak: best } });
  }

  // --- Drawing ---

  private animate(dt: number): void {
    const { me, them } = this.contest;
    this.me.step(dt, me);
    this.them.step(dt, them);
    this.seller.step(dt, this.serving);
    this.cheer -= dt;
    this.crowd.setFrame(this.cheer > 0 ? 1 : 0).setY(-STEEL + 6 - (this.cheer > 0 ? Math.round(Math.abs(Math.sin(this.clock * 9)) * 3) : 0));
    this.pots.forEach((pot, i) => pot.setFrame(Math.floor(this.clock * 3 + i) % 3));
    if ((this.frameIn -= dt) <= 0) {
      this.frameIn = DRAWN;
      const [mine, theirs] = this.phase !== 'after' ? ['calm', 'calm'] as const : me.score > them.score ? ['won', 'lost'] as const : ['lost', 'won'] as const;
      this.me.draw(me, mine);
      this.them.draw(them, theirs);
      this.seller.draw(this.serving);
      this.weep();
    }
    this.place('me', me);
    this.place('them', them);
    this.measure(me);
    this.chalk(me, them);
  }

  /** What chilli does to eyes. */
  private weep(): void {
    for (const who of ['me', 'them'] as const) {
      const { heat, frozen } = this.contest[who];
      if (heat < 0.62 || Math.random() > (frozen > 0 ? 0.7 : (heat - 0.55) * 0.6)) continue;
      const { x, y } = this[who].at(PLACES.mouth);
      this.tears.emitParticleAt(x + (Math.random() < 0.5 ? -11 : 3), y - 11, 1);
    }
  }

  private place(who: 'me' | 'them', { hand, plate, big }: Eater): void {
    const shell = this.shells[who];
    const { x, y } = this[who].fingers;
    const wet = hand.doing === 'dipping' || hand.doing === 'ready' ? POT_IDS.indexOf(hand.pot) + 1 : 0;
    shell.setVisible(hand.doing !== 'empty' && hand.doing !== 'chewing').setPosition(Math.round(x), Math.round(y)).setFrame(wet).setScale(big ? 2 : 1);
    // In the pot only the fingers show.
    shell.setDepth(hand.doing === 'dipping' ? DEPTH.counter : DEPTH.hand);
    this.leaves[who].setFrame(who === 'me' ? plate : hand.doing === 'holding' ? 3 : 2);
  }

  private measure({ hand, fill }: Eater): void {
    const wet = hand.doing === 'dipping' || hand.doing === 'ready' ? hand.pot : null;
    this.gauge.setVisible(!!wet && this.phase === 'eating');
    if (!wet) return;
    const shaking = fill > FULL + 0.18 ? Math.round(Math.sin(this.clock * 70)) : 0;
    this.gauge.setTexture('puff-gauge-' + wet, Math.min(GAUGE.steps, Math.round(fill * GAUGE.steps))).setPosition(-APART + 66 + shaking, -STEEL - 12);
  }

  private chalk(me: Eater, them: Eater): void {
    const now = `${me.score}:${them.score}`;
    if (now === this.written) return;
    this.written = now;
    const first = this.rival.name.replace(/,.*/, '').split(' ').at(-1)!.toUpperCase();
    this.hang('puff-slate-me', slate('YOU', me.score, me.score > them.score), -APART);
    this.hang('puff-slate-them', slate(first, them.score, them.score > me.score), APART);
  }

  private hang(key: string, pix: Pix, x: number): void {
    this.children.getByName(key)?.destroy();
    this.add.image(x - (pix.w >> 1), -STEEL - 146, canvas(this, key, pix)).setOrigin(0).setDepth(DEPTH.slate).setName(key);
  }

  // --- Words ---

  private say(words: string, who: 'them'): void {
    this.hush();
    const pix = note(words);
    const x = Math.min(this[who].image.x + 78 - pix.w, this.scale.width / 2 - pix.w - 4);
    this.add.image(Math.round(x), -STEEL - 68 - pix.h, canvas(this, 'puff-note', pix)).setOrigin(0).setDepth(DEPTH.slate + 1).setName('puff-note');
  }

  private hush(): void {
    this.children.getByName('puff-note')?.destroy();
  }

  private hint(): string {
    const { contest: { me, glass: full }, phase } = this;
    if (phase === 'ready') return 'Hold ←, ↓ or → to fill a shell. Let go at the gold marks. ↑ eats it. · ↑ to begin';
    if (phase === 'after') return '↑ to get up';
    if (me.frozen > 0) return 'Fan. ← → ← →';
    if (me.heat > 0.72) return full ? 'Hot. ← tamarind cools, or E drinks the buttermilk, once' : 'Hot. ← tamarind cools it down';
    if (me.hand.doing === 'ready') return '↑ eat it';
    if (me.hand.doing === 'dipping') return 'Let go at the gold marks';
    return me.plate ? '← sweet   ↓ mint   → hot, worth more' : 'Wait for the Professor';
  }

  private tell(): void {
    const { contest, clock, shout } = this;
    const { me, left } = { me: contest.me, left: Math.ceil(contest.left) };
    const words = clock < shout.until ? shout.text : '';
    const heat = Math.round(me.heat * 20) / 20;
    const hint = this.hint();
    const now = [left, words, heat, hint, contest.streak].join('|');
    if (now === this.told) return;
    this.told = now;
    this.glass.setFrame(Number(!contest.glass));
    this.hud({
      title: 'Spiced water puffs', stats: [['Time', String(left)], ['Full in a row', String(contest.streak)]], hint, shout: words, tone: shout.tone,
      meters: [{ label: 'Chilli', value: heat, tone: heat > 0.7 ? 'bad' : heat > 0.4 ? 'gold' : 'good' }],
    });
  }
}

type Reaction = (game: PuffContest, who: 'me' | 'them', points: number) => void;
const REACTIONS: Partial<Record<Moment, Reaction>> = {
  served: game => game.serve('me'),
  missed: game => {
    game.serve('them');
    game.call('Your leaf is full. Next door says thank you', 'bad', 1);
  },
  take: game => game.sounds.cue('tap', { volume: 0.06, rate: 1.4 }),
  splash: (game, who) => {
    game.sounds.cue('pour', { volume: 0.07, rate: 1.3 });
    game.splash(who, 5);
  },
  lift: (game, who) => game.splash(who, 4),
  bite: (game, who, points) => game.bitten(who, points, false),
  full: (game, who, points) => game.bitten(who, points, true),
  burst: (game, who) => {
    game.sounds.cue('splash', { volume: 0.14 });
    game.splash(who, 26);
    game.hit(0.004);
    game.call('On the shirt', 'bad', 0.8);
  },
  freeze: (game, who) => {
    game.sounds.cue(who === 'me' ? 'groan' : 'cheer', { volume: 0.12 });
    if (who === 'them') return game.clap(1);
    game.hit(0.008);
    game.call('Fire', 'bad', 1.2);
  },
  cooled: game => game.sounds.cue('whoosh', { volume: 0.08, rate: 0.7 }),
  drink: game => {
    game.sounds.cue('slurp', { volume: 0.16 });
    game.call('Buttermilk', 'info', 0.9);
  },
  big: game => {
    game.sounds.cue('level-up', { volume: 0.09 });
    game.clap(1.2);
    game.call('Five in a row. Here comes the big one', 'gold', 1.4);
  },
  last: game => {
    game.sounds.cue('dhol', { volume: 0.16 });
    game.clap(2);
    game.call('Last call. Everything counts twice', 'gold', 1.8);
  },
};
