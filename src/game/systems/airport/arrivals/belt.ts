import type Phaser from 'phaser';
import { BLACK_CASES } from '../../../art/airport/props.ts';
import { ARRIVALS, place } from '../../../art/airport/plan.ts';
import { rupees } from '../../../format.ts';
import { applyEffects } from '../../../life/effects.ts';
import { COMPENSATION, reportLost, strays } from '../../../life/flights/arrival.ts';
import { through } from '../../../life/flights/hall.ts';
import { at, flightsOf, note, once, paidFor } from '../../../life/flights/state.ts';
import { leg, things } from '../../../life/journey.ts';
import type { Country } from '../../../life/papers.ts';
import { advanceMinutes } from '../../../simulation.ts';
import { Clutter } from '../../garage/props.ts';
import { perform, type Line } from '../../office/script.ts';
import type { SimState } from '../../../types.ts';
import type { Point, World } from '../../world.ts';
import { Flyer, prop, says, traveller, type Stage } from '../people.ts';

const BAGS = 15;
/** Seconds for one time round. */
const ROUND = 26;
/** Far enough for whoever stands below the belt, where most people come from. */
const REACH = 28;
/** His comes when half the others have already gone home. */
const HIS_TURN = { from: 9, spread: 12 } as const;
const GONE_EVERY = 3.6;
/** Nobody has to watch for long how nothing comes. */
const LOST_EVERY = 2.2;
const TRACER = 'Ms Weber, lost bags';

interface Bag { image: Phaser.GameObjects.Image; tag: Phaser.GameObjects.Image | null; at: number; his: boolean }

const WRONG = [
  '“That one has a cat in it.”', '“This is my life, please, put it down.”', 'It is full of cheese. Mine was full of pickle. A fair exchange, but no.', '“We all have this one,” says a man with the same one.', 'Lighter than mine. Somebody travels without a mother.',
] as const;

/** One smells it, or hears it, before one opens anything. On the way home it is an old story. */
function harmed(state: SimState): string {
  if (leg(state) === 'back') return '';
  const spoilt = things(state).filter(one => one.spoilt && one.in === 'case').map(({ id }) => id);
  if (spoilt.includes('pickle')) return 'It is warm at one corner, and orange. The pickle has got out. My shirts will smell of home for the whole journey.';
  return spoilt.length ? 'Something in there is flat now that had a shape in Delhi. It said “fragile” on it, in Mum’s handwriting.' : '';
}

/** Forty black suitcases, one of which is his. He is sure that he will know it. */
export class BeltRoom implements Stage {
  private readonly clutter: Clutter;
  private readonly bags: Bag[] = [];
  private readonly waiting: Flyer[];
  private readonly tracer: Flyer;
  private readonly lost: boolean;
  private clock = 0;
  private left = GONE_EVERY;
  private wrong = 0;
  private stopped = false;
  private greeted = false;

  constructor(private readonly world: World, where: Country | null, private readonly onCase: () => void) {
    const { x, y, w, h } = ARRIVALS.belt;
    this.clutter = new Clutter(world);
    this.lost = !!where && strays(world.state);
    this.clutter.wall(...this.box(x, y + 4, w, h));
    const window = place({ x: 706, y: 150 });
    this.clutter.image(prop(world, 'lost', window));
    this.clutter.wall(window.x - 31, window.y - 12, 62, 12);
    this.tracer = new Flyer(world, 'tracer', { x: window.x, y: window.y - 15 }, window.y + 0.1);
    this.tracer.image.setCrop(0, 0, 16, 15);
    this.waiting = Array.from({ length: 9 }, (_, i) => new Flyer(world, traveller(i * 7 + world.state.day), place({ x: x + 14 + i * 29, y: i % 3 === 1 ? y - 8 : y + h + 20 + (i % 2) * 6 })).face(i % 3 === 1 ? 'down' : 'up'));
    for (let i = 0; i < BAGS; i++) this.put(i, i / BAGS, false);
    this.clutter.spot({ id: 'fly:grab', at: world.player, radius: 4, prompt: () => this.near ? 'Lift this one' : null, use: () => this.lift() });
    this.clutter.spot({ id: 'fly:lost', at: { x: window.x, y: window.y + 10 }, radius: 24, prompt: () => this.missing ? 'Lost bags' : null, speaker: TRACER, use: () => this.report() });
  }

  private box(x: number, y: number, w: number, h: number): [number, number, number, number] {
    const corner = place({ x, y });
    return [corner.x, corner.y, w, h];
  }

  private get active(): boolean {
    return at(this.world.state, 'belt');
  }

  /** It has stopped, and he is still standing there. */
  private get missing(): boolean {
    return this.active && this.lost && this.stopped;
  }

  private put(i: number, share: number, his: boolean): void {
    const { world } = this;
    const { tag } = flightsOf(world.state);
    const image = prop(world, his ? 'bag-mine' : `bag${i % BLACK_CASES}`, { x: 0, y: 0 });
    // Everybody's aunt has the idea with the red ribbon.
    const shown = his ? tag : i % 5 === 2 ? 'ribbon' : null;
    this.bags.push({ image, tag: shown ? prop(world, `tag-${shown}`, { x: 0, y: 0 }) : null, at: share, his });
  }

  /** A point on the loop, 0 to 1, clockwise from the top left corner. */
  private along(share: number): Point {
    const { x, y, w, h } = ARRIVALS.belt;
    const [across, down] = [w - 26, h - 20];
    let far = (share % 1) * 2 * (across + down);
    if (far < across) return place({ x: x + 13 + far, y: y + 18 });
    if ((far -= across) < down) return place({ x: x + 13 + across, y: y + 18 + far });
    if ((far -= down) < across) return place({ x: x + 13 + across - far, y: y + 18 + down });
    return place({ x: x + 13, y: y + 18 + down - (far - across) });
  }

  private get near(): Bag | null {
    if (!this.active || this.stopped) return null;
    const { player } = this.world;
    const list = this.bags.map(bag => ({ bag, far: Math.hypot(bag.image.x - player.x, bag.image.y - 6 - player.y) })).filter(({ far }) => far < REACH);
    return list.sort((a, b) => a.far - b.far)[0]?.bag ?? null;
  }

  private lift(): void {
    const { world, near } = this;
    if (!near) return;
    world.audio.cue('grunt', { volume: 0.08 });
    if (near.his) return this.found(near);
    world.apply(state => applyEffects(advanceMinutes(state, 1), { fun: -1 }));
    const words = WRONG[this.wrong++ % WRONG.length];
    if (words.startsWith('“') && words.endsWith('”')) world.shout(words.slice(1, -1), near.image, 'The owner', 2600);
    else world.speak(words, 2800);
    world.scene.tweens.add({ targets: near.image, scale: 1.15, duration: 140, yoyo: true });
  }

  private found(bag: Bag): void {
    const { world } = this;
    this.remove(bag);
    world.audio.cue('quest', { volume: 0.09 });
    world.apply(state => through(applyEffects(state, { fun: 5 }), 'belt'));
    const mine = this.wrong > 2 ? `Mine. I would have known it anywhere. I have now also known ${this.wrong} others.` : 'Mine. It has a scratch from a staircase in Goa, and we are very happy to see each other.';
    const harm = harmed(world.state);
    if (harm) perform(world, [{ text: mine }, { text: harm }], () => {});
    else world.speak(mine, 4000);
    this.onCase();
  }

  private remove(bag: Bag): void {
    bag.image.destroy();
    bag.tag?.destroy();
    this.bags.splice(this.bags.indexOf(bag), 1);
  }

  // --- The others, and nobody ---

  private othersTake(dt: number): void {
    this.left -= dt;
    if (this.left > 0) return;
    this.left = this.lost ? LOST_EVERY : GONE_EVERY;
    const theirs = this.bags.filter(({ his }) => !his);
    const one = this.waiting.find(each => !each.walking && each.image.visible);
    if (theirs.length > 3 && one) {
      this.remove(theirs[Math.floor(Math.random() * theirs.length)]);
      const { x, w, to } = ARRIVALS.belt;
      // Round the end of the belt, and not over it.
      const corner = { x: place({ x: x + w + 18, y: 0 }).x, y: one.y };
      one.go([corner, place({ x: to - 20, y: 226 }), place({ x: to + 6, y: 214 })], () => one.image.setVisible(false));
    } else if (this.lost) this.halt();
  }

  private halt(): void {
    const { world } = this;
    this.stopped = true;
    world.audio.cue('clank', { volume: 0.06, rate: 0.6 });
    world.track('fly', { title: 'Lost bags', detail: 'The window behind the belt', icon: 'fly-case', tone: 'gold', order: 0, target: place({ x: 706, y: 162 }) });
    world.speak('The belt stops. Three cases are left, and they belong to each other. None of them is mine. There is a window for people like me.', 5000);
  }

  private report(): void {
    const { world, tracer } = this;
    const say = says(tracer, TRACER);
    world.menu({
      title: 'Please describe your suitcase.',
      options: [
        { id: 'black', label: 'It is black', icon: 'fly-case' }, { id: 'pickle', label: 'It smells a little of mango', icon: 'heart' }, { id: 'tag', label: flightsOf(world.state).tag ? 'There is something tied to the handle' : 'It has a scratch from Goa', icon: 'papers-eye' },
      ],
    }, id => {
      const answers: Record<string, string> = { black: 'I have six hundred. Congratulations.', pickle: 'That helps, truly. Our dog will be thrilled.', tag: 'Good. That is a real answer. I do not get many.' };
      const lines: Line[] = [say(answers[id]), say('It has gone to another country. They do that. It comes to your address in two days, and until then you may buy what you need.')];
      perform(world, lines, () => this.file());
    }, { cancel: null, from: { at: tracer, speaker: TRACER } });
  }

  private file(): void {
    const { world } = this;
    const insured = paidFor(world.state, 'insurance');
    world.apply(state => through(reportLost(advanceMinutes(state, 20)), 'belt'));
    world.audio.play('cash');
    world.toast(`+${rupees(COMPENSATION.airline + (insured ? COMPENSATION.insurance : 0))}`, { text: insured ? 'The airline is sorry, and the box that ticked itself is even sorrier. They write every day where it is.' : 'The airline is sorry in writing. They write every day where it is.', icon: 'fly-case' });
  }

  /** People with one small bag walk past all this like kings. */
  private skip(): void {
    this.world.apply(state => through(state, 'belt'));
    this.world.speak('Everything I own is on my back. I walk past a crowd of people who are watching a rubber band go round.', 4000);
  }

  update(dt: number): void {
    const { world, active } = this;
    if (active && !paidFor(world.state, 'bag')) return this.skip();
    if (!this.stopped) for (const bag of this.bags) this.roll(bag, dt);
    for (const one of this.waiting) one.update(dt);
    if (!active || this.stopped) return;
    this.greet();
    this.clock += dt;
    this.othersTake(dt);
    const due = HIS_TURN.from + (world.state.day * 7) % HIS_TURN.spread;
    if (!this.lost && this.clock > due && this.gap && !this.bags.some(({ his }) => his)) this.put(0, 0.98, true);
  }

  /** Room on the rubber at 0.98, where new ones fall down, so that nobody lifts two at once. */
  private get gap(): boolean {
    return this.bags.every(({ at }) => Math.abs((at + 0.52) % 1 - 0.5) > 0.05);
  }

  private greet(): void {
    if (this.greeted) return;
    this.greeted = true;
    const { world } = this;
    if (once(world.state, 'belt')) return;
    world.apply(state => note(state, 'belt'));
    world.speak(flightsOf(world.state).tag ? 'Black. Black. Black. And somewhere among them something is tied to a handle.' : 'Black. Black. Black. Mine is the black one, with a small scratch from Goa.', 4200);
  }

  private roll(bag: Bag, dt: number): void {
    bag.at += dt / ROUND;
    const { x, y } = this.along(bag.at);
    bag.image.setPosition(x, y).setDepth(y + 2);
    bag.tag?.setPosition(x - 8, y - 2).setDepth(y + 2.1);
  }

  destroy(): void {
    this.clutter.clear();
    for (const { image, tag } of this.bags) {
      image.destroy();
      tag?.destroy();
    }
    for (const one of [...this.waiting, this.tracer]) one.destroy();
  }
}
