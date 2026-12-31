import type Phaser from 'phaser';
import { kerchief, little, mat } from '../../art/treats/little.ts';
import { figureOf } from '../../life/body.ts';
import { arrive, help, mealTime, shareMeal, sitQuietly, templeOpen } from '../../life/treats/leisure.ts';
import { treatsOf } from '../../life/treats/state.ts';
import { registerSprite } from '../../textures.ts';
import type { SimState } from '../../types.ts';
import { Figure, LIFE_ATLAS } from '../crowd/figure.ts';
import { remember } from '../crowd/notice.ts';
import type { Hands, Job } from '../gali/hands.ts';
import type { World } from '../world.ts';
import { curtain, Moment, onFoot, pick, quote, type Seat } from './kit.ts';
import { TEMPLE } from './lines.ts';
import { MAT, TEMPLE_AT, TEMPLE_YARD } from './spots.ts';

const { rack: RACK, water: WATER, kitchen: KITCHEN } = TEMPLE_AT;
const EATERS = ['sardarElder', 'visitorWoman', 'visitor', 'patkaBoy'] as const;
const [SIT, EAT, BEND] = [12, 15, 16];
const SERVES = 5.5;
const EATS = 5;
const THINKS = 5.5;
/** Seconds to hear what is asked of him. */
const ASKS = 2.2;
/** Further than this from the water, somebody has carried him off. */
const FAR = 30;
/** Minutes that sitting there is worth, however long it felt. */
const PEACE = 15;

const JOBS: readonly { say: string; work: Job['work'] }[] = [
  { say: 'The lentils want stirring. Slowly, all the way to the bottom.', work: { verb: 'turns', count: 16 } },
  { say: 'Carry this water along the row. Full up to the top, sorry.', work: { verb: 'balance', seconds: 8 } },
  { say: 'Plates. They come faster than you think.', work: { verb: 'catch', times: 6 } },
];

/** The temple beside the pool. Shoes stay at the rack, a cloth goes over his hair, and nothing here is counted out loud. */
export class Temple {
  private readonly world: World;
  private readonly hands: Hands;
  private readonly seat: Seat;
  private readonly moment: Moment;
  private readonly shoes: Phaser.GameObjects.Image;
  private cloth: Phaser.GameObjects.Image | null = null;
  private bare = false;
  private sitting: { seconds: number; thinkIn: number; thought: number } | null = null;
  private meal: { t: number; laid: Phaser.GameObjects.Image[] } | null = null;
  /** Whoever eats beside him, and the one who brings the bread. They are drawn once and then reused. */
  private readonly row: readonly Figure[];
  private readonly server: Figure;

  constructor(world: World, hands: Hands, seat: Seat) {
    [this.world, this.hands, this.seat] = [world, hands, seat];
    this.moment = new Moment(world);
    this.row = EATERS.map(() => new Figure(world.scene));
    this.server = new Figure(world.scene);
    registerSprite(world.scene, 'temple-shoes', little.shoes);
    this.shoes = world.scene.add.image(RACK.x + 14, RACK.y - 12, 'temple-shoes').setOrigin(0.5, 1).setDepth(RACK.y - 11).setVisible(false);
    world.addSpot({ id: 'temple-rack', speaker: 'Harnek, at the shoes', radius: 20, at: RACK, prompt: () => this.rackPrompt(), use: () => this.bare ? this.leave() : this.enter() });
    world.addSpot({ id: 'temple-water', radius: 20, at: WATER, prompt: () => this.sitting ? 'Get up' : this.here ? 'Sit by the water' : null, use: () => this.water() });
    world.addSpot({ id: 'temple-kitchen', speaker: 'Mehar, in the kitchen', radius: 22, at: KITCHEN, prompt: () => this.here && !this.meal ? 'Ask in the kitchen' : null, use: () => this.kitchen() });
  }

  private get here(): boolean {
    return onFoot(this.world.state) && templeOpen(this.world.state) && !this.hands.busy;
  }

  private rackPrompt(): string | null {
    // The door closes at ten. The man at the shoes stays until the last pair is gone.
    if (this.bare) return this.hands.busy || this.sitting || this.meal ? null : 'Take your shoes back';
    return this.here ? 'Leave your shoes and cover your head' : null;
  }

  // --- At the rack ---

  private enter(): void {
    const { world } = this;
    this.bare = true;
    this.cover();
    world.audio.cue('tap', { volume: 0.05, rate: 0.7 });
    world.apply(arrive);
    const { visits } = treatsOf(world.state).temple;
    if (remember(world, 'temple')) world.speak(TEMPLE.first, 4200);
    else world.speak(quote(visits > 5 ? TEMPLE.known : pick(TEMPLE.shoes, visits)), 3600);
  }

  private leave(words: string = quote(TEMPLE.back)): void {
    this.uncover();
    this.world.speak(words, 2800);
  }

  private cover(): void {
    const { scene, state, player } = this.world;
    const { look } = figureOf(state);
    const key = `temple-cloth-${look.height}-${look.hair === 'turban'}`;
    registerSprite(scene, key, kerchief(figureOf(state)));
    this.cloth = scene.add.image(player.x, player.y, key, 0).setOrigin(player.originX, player.originY);
    this.shoes.setVisible(true);
    this.follow();
  }

  private uncover(): void {
    this.bare = false;
    this.cloth?.destroy();
    this.cloth = null;
    this.shoes.setVisible(false);
  }

  private follow(): void {
    const { player } = this.world;
    this.cloth?.setPosition(player.x, player.y).setDepth(player.depth + 0.01).setFrame(player.frame.name).setVisible(player.visible);
  }

  /** Somebody always runs after him with them. */
  private strayed(): boolean {
    const { player: { x, y }, state } = this.world;
    return !onFoot(state) || x < TEMPLE_YARD.left || x > TEMPLE_YARD.right || y < TEMPLE_YARD.top || y > TEMPLE_YARD.bottom;
  }

  private barefoot(): boolean {
    if (!this.bare) this.world.speak(TEMPLE.bare, 3200);
    return this.bare;
  }

  // --- By the water ---

  private water(): void {
    if (this.sitting) return this.getUp();
    if (!this.barefoot()) return;
    const { world } = this;
    this.seat.sit(WATER, 'back', true);
    this.sitting = { seconds: 0, thinkIn: 1.4, thought: treatsOf(world.state).temple.visits };
    world.audio.cue('bell', { volume: 0.03, rate: 0.6 });
  }

  private thoughts(): readonly string[] {
    const hour = this.world.state.minuteOfDay / 60;
    return TEMPLE.water[hour < 8 ? 'dawn' : hour < 17 ? 'day' : hour < 19.5 ? 'dusk' : 'night'];
  }

  private sit(dt: number): void {
    const { sitting, world } = this;
    if (!sitting) return;
    // Any step is getting up.
    if (!this.seat.taken) return this.getUp();
    sitting.seconds += dt;
    if ((sitting.thinkIn -= dt) > 0) return;
    sitting.thinkIn = THINKS;
    world.speak(pick(this.thoughts(), sitting.thought++), 4800);
  }

  private getUp(): void {
    const { world, sitting } = this;
    if (!sitting) return;
    this.sitting = null;
    this.seat.rise();
    if (Math.hypot(world.player.x - WATER.x, world.player.y - WATER.y) > FAR) return;
    if (sitting.seconds < 4) return world.speak('', 1);
    const minutes = Math.min(PEACE, Math.ceil(sitting.seconds));
    curtain(world, state => sitQuietly(state, minutes), () => world.speak(pick(TEMPLE.upFrom, world.state.day), 3600));
  }

  // --- In the kitchen ---

  private kitchen(): void {
    if (!this.barefoot()) return;
    const { world } = this;
    const { state } = world;
    const serving = mealTime(state);
    const { hours, visits } = treatsOf(state).temple;
    const hello = TEMPLE.names[Math.min(TEMPLE.names.length - 1, (hours ? 1 : 0) + Math.floor(visits / 3))].replace('Aman', state.life.body.name);
    world.menu({ title: quote(serving ? hello : TEMPLE.noMeal), options: [
      serving ? { id: 'eat', label: 'Sit down in the row and eat', icon: 'tr-soup' } : { id: 'bread', label: 'Have some bread', icon: 'tr-soup' },
      { id: 'help', label: 'Help for an hour', icon: 'tr-lotus', disabled: state.life.needs.energy < 8 },
    ] }, id => id === 'help' ? this.work() : this.eat(), { cancel: 'Only looking in' });
  }

  private eat(): void {
    const { world } = this;
    world.occupy(true);
    this.seat.sit({ x: MAT.his, y: MAT.y }, 'front', true);
    this.meal = { t: 0, laid: this.lay() };
    this.dine(0);
  }

  /** A mat for the row, and a plate that reaches him when the bread does. */
  private lay(): Phaser.GameObjects.Image[] {
    const { scene } = this.world;
    registerSprite(scene, 'temple-mat', mat(MAT.xs[3] - MAT.xs[0] + 30));
    return [
      scene.add.image(MAT.his, MAT.y + 5, 'temple-mat').setOrigin(0.5, 1).setDepth(2.9),
      scene.add.image(MAT.his, MAT.y + 1, LIFE_ATLAS, 'plate:0').setOrigin(0.5, 1).setDepth(MAT.y + 0.1).setVisible(false),
    ];
  }

  /** Bread comes along the row, one after another, and everybody gets the same. */
  private dine(dt: number): void {
    const { meal } = this;
    if (!meal || meal.t > SERVES + EATS) return;
    // Something carried him off with his mouth full.
    if (!this.seat.taken) {
      this.clearMeal();
      return this.world.occupy(false);
    }
    meal.t += dt;
    const at = Math.min(1, meal.t / SERVES);
    const x = MAT.xs[0] - 22 + at * 104;
    const served = (place: number): boolean => x > place;
    meal.laid[1].setVisible(served(MAT.his));
    this.row.forEach((figure, i) => {
      const chews = served(MAT.xs[i]) && Math.floor(meal.t * 1.4 + i * 0.7) % 3 === 0;
      figure.show({ frame: `${EATERS[i]}:${chews ? EAT : SIT}`, x: MAT.xs[i], y: MAT.y, carry: served(MAT.xs[i]) ? { frame: 'plate:0', dx: 0, dy: -5 } : null });
    });
    const bends = at < 1 && Math.abs(((x - MAT.xs[0]) / 16) % 1 - 0.5) < 0.24;
    this.server.show({ frame: `sardar:${bends ? BEND : at < 1 ? 9 + Math.floor(meal.t * 5) % 3 : 0}`, x, y: MAT.y + 13, carry: { frame: 'plate:0', dx: 4, dy: -8 } });
    if (meal.t > SERVES + EATS) this.finishMeal();
  }

  private finishMeal(): void {
    const { world } = this;
    const poor = world.state.balanceInr <= 100;
    curtain(world, shareMeal, () => {
      this.clearMeal();
      this.seat.rise();
      world.teleport(KITCHEN.x, KITCHEN.y);
      world.speak(poor && remember(world, 'temple-poor') ? TEMPLE.broke : pick(TEMPLE.meal, world.state.day), 4800);
    });
  }

  private clearMeal(): void {
    if (!this.meal) return;
    for (const figure of [...this.row, this.server]) figure.hide();
    for (const image of this.meal.laid) image.destroy();
    this.meal = null;
  }

  private work(): void {
    const { world, hands } = this;
    const { hours } = treatsOf(world.state).temple;
    const { say, work } = pick(JOBS, hours);
    world.speak(quote(say), ASKS * 1000);
    // However it goes, somebody was fed by it.
    this.moment.start(ASKS, () => hands.start({ work, done: () => curtain(world, help, () => world.speak(pick(TEMPLE.helped, hours), 4600)) }));
  }

  // --- Every day ---

  update(dt: number): void {
    this.moment.update(dt);
    this.sit(dt);
    this.dine(dt);
    if (!this.bare) return;
    this.follow();
    if (this.strayed()) this.leave(TEMPLE.forgot);
  }

  /** On a day with nothing in his pocket, somebody tells him about the kitchen. Once. */
  time(before: SimState): void {
    const { world } = this;
    const { balanceInr, health } = world.state;
    if (balanceInr > 60 || health > 60 || Math.floor(before.minuteOfDay / 30) === Math.floor(world.state.minuteOfDay / 30) || !remember(world, 'temple-told')) return;
    world.toast('Nobody has to be hungry', { text: 'The temple on the ring road cooks for whoever comes, from noon to three and from seven to nine. It is free, for everybody.', icon: 'tr-lotus' });
  }

  destroy(): void {
    this.clearMeal();
  }
}
