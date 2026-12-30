import type Phaser from 'phaser';
import { laneSprites } from '../../../art/trips/lane.ts';
import { LIFE_ATLAS } from '../../../systems/crowd/figure.ts';
import { registerSprite } from '../../../textures.ts';
import { COURSE, Lane, type Kind, type LaneEvent, type Thing } from '../rules/lane.ts';
import type { Scenery } from '../scenery.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
const FEET = [186, 212, 238] as const;
/** Where the rickshaw is on the screen. */
const AT = 92;
/** Row of the picture at the top of the screen. */
const TOP = 28;
/** Where Salim’s stand is, and the street begins. */
const FROM = 560;
const WALKERS = ['uncle', 'salwar', 'clerk', 'sareeGreen', 'student', 'visitor', 'hijab', 'schoolboy'] as const;
const CRIES: Readonly<Record<Kind, readonly string[]>> = {
  walker: ['My foot has the right of way.', 'You with the cake. I saw that.'], porter: ['Forty kilos. And now you.'], cow: ['The cow has not moved. The cow has never moved.'], cart: ['The cart was here first. Since 1970.'], hole: ['That was the road.'], pigeons: [],
};
const LADY = ['Slowly. Quickly. But slowly.', 'It says “Happy Birthday Tony” on it. It should also say so at the end.', 'My sister said take a taxi.', 'Breathe in, we will fit.'];

/** Salim sits on the wall and watches. In the back sits a lady with a cake. */
export class Weave implements Act {
  private readonly lane = new Lane(Math.random);
  private readonly scenery: Scenery;
  private readonly things: Image[];
  private readonly cart: Image;
  private readonly cake: Image;
  private readonly ring: Image;
  private readonly crumbs: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly faster: () => boolean;
  private readonly slower: () => boolean;
  private y: number = FEET[1];
  private nextWords = 3;
  private said = 0;

  constructor(private readonly stage: ActStage) {
    const { scene } = stage;
    this.scenery = stage.scenery({ x: FROM, y: TOP, scale: 1, loop: true, without: ['handcart', 'sackPile', 'rickshaw', 'grain', 'crates', 'desk', 'openDoor'] });
    for (const [key, sprite] of Object.entries(laneSprites)) registerSprite(scene, 'outing-' + key, sprite);
    this.things = this.lane.things.map((thing, i) => this.put(thing, i));
    this.cart = stage.image('trips-chandni', AT, 0, 10, 'puller:0');
    this.cake = scene.add.image(0, 0, 'outing-cake', 0).setOrigin(0.5, 1).setDepth(11);
    this.ring = scene.add.image(0, 0, 'outing-ring').setDepth(FRONT).setVisible(false);
    this.crumbs = scene.add.particles(0, 0, 'outing-crumbs', { speed: { min: 30, max: 110 }, angle: { min: 200, max: 340 }, gravityY: 300, lifespan: 700, emitting: false }).setDepth(12);
    this.faster = stage.hold('D RIGHT');
    this.slower = stage.hold('A LEFT');
    stage.press('W UP', () => this.steer(-1));
    stage.press('S DOWN', () => this.steer(1));
    stage.press('SPACE E', () => this.bell());
    stage.audio.bed('bazaar', 0.1);
    stage.say('To my sister’s. It is only a little way. The cake is only a little cake.', AT + 40, FEET[1] - TOP - 66, 3.4);
    this.draw();
  }

  private put({ kind }: Thing, i: number): Image {
    if (kind === 'hole') return this.stage.scene.add.image(0, 0, 'outing-hole').setOrigin(0.5, 0.8);
    if (kind === 'cart') return this.stage.image('trips-chandni', 0, 0, 5, 'handcart:0');
    if (kind === 'cow') return this.stage.image(LIFE_ATLAS, 0, 0, 5, `cow-${i % 2 ? 'white' : 'black'}:0`);
    if (kind === 'pigeons') return this.stage.image(LIFE_ATLAS, 0, 0, 5, 'pigeon:0');
    return this.stage.person(kind === 'porter' ? 'porter' : WALKERS[i % WALKERS.length], 0, 0, 5, 6);
  }

  private steer(by: -1 | 1): void {
    if (this.lane.steer(by)) this.stage.audio.cue('tick', { volume: 0.05 });
  }

  private bell(): void {
    this.stage.audio.cue('bell', { volume: 0.12, rate: 1.7 });
    this.lane.ring(Math.random);
    this.ring.setVisible(true).setPosition(AT + 44, this.y - TOP - 26).setAlpha(1);
    this.stage.scene.tweens.add({ targets: this.ring, x: AT + 76, alpha: 0, duration: 380 });
  }

  update(dt: number): void {
    const { lane, stage } = this;
    for (const event of lane.step(dt, this.faster() ? 1 : this.slower() ? -1 : 0)) this.happen(event);
    this.y += (FEET[lane.lane] - this.y) * Math.min(1, dt * 11);
    for (const thing of lane.things) if (thing.aside && Math.abs(thing.aside) < 24) thing.aside += Math.sign(thing.aside) * dt * 58;
    if (stage.clock > this.nextWords && !lane.over) {
      this.nextWords = stage.clock + 7;
      stage.say(LADY[this.said++ % LADY.length], AT + 20, this.y - TOP - 50, 2.4);
    }
    this.draw();
  }

  private happen(event: LaneEvent): void {
    const { stage, lane } = this;
    if (event === 'end') return stage.end({ quality: lane.quality, score: Math.round(lane.quality * 100), words: lane.cake > 60 ? 'All three floors' : lane.cake > 0 ? 'Still a cake' : 'It was a cake' });
    if (event === 'flutter') return stage.audio.cue('wings', { volume: 0.1 });
    const thing = lane.things.filter(({ hit }) => hit).at(-1)!;
    stage.audio.cue(event === 'jolt' ? 'bounce' : 'groan', { volume: 0.09 });
    stage.shout(event === 'jolt' ? 'Icing' : 'Bump', 'bad');
    stage.scene.cameras.main.shake(180, 0.006);
    this.crumbs.emitParticleAt(AT - 18, this.y - TOP - 26, 9);
    this.nextWords = stage.clock + 5;
    stage.say(CRIES[thing.kind][this.said++ % CRIES[thing.kind].length], AT + 100, this.y - TOP - 34, 2);
  }

  private draw(): void {
    const { lane, stage } = this;
    this.scenery.look(FROM + lane.x);
    const y = Math.round(this.y) - TOP;
    this.cart.setPosition(AT, y).setDepth(10 + this.y / 1000).setFrame(`puller:${Math.floor(lane.x / 9) % 4}`);
    this.cake.setPosition(AT - 16, y - 24 + Math.floor(lane.x / 14) % 2).setDepth(10.01 + this.y / 1000).setFrame(lane.cake > 75 ? 0 : lane.cake > 50 ? 1 : lane.cake > 22 ? 2 : 3);
    for (const [i, thing] of lane.things.entries()) this.place(this.things[i], thing, stage.clock);
  }

  private place(image: Image, thing: Thing, clock: number): void {
    const { lane, x, kind, aside, hit } = thing;
    const at = AT + x - this.lane.x + 14;
    image.setVisible(at > -60 && at < this.stage.w + 60);
    if (!image.visible) return;
    const flying = kind === 'pigeons' && hit;
    const y = FEET[lane] + (kind === 'hole' ? 0 : aside);
    image.setPosition(Math.round(at), Math.round(y - TOP - (flying ? (this.lane.x - x + 30) * 1.4 : 0))).setDepth((kind === 'hole' ? 4.9 : 10) + y / 1000);
    if (kind === 'walker' || kind === 'porter') image.setFrame(`${image.name}:${aside && Math.abs(aside) < 24 ? (aside < 0 ? 3 : 0) + 1 + Math.floor(clock * 8) % 2 : 6}`);
    else if (kind === 'cow') image.setFrame(`${image.frame.name.split(':')[0]}:${Math.floor(clock * 0.7 + x) % 2}`);
    else if (kind === 'pigeons') image.setFrame(`pigeon:${flying ? 2 + Math.floor(clock * 12) % 2 : Math.floor(clock * 3) % 2}`);
  }

  view(): ReturnType<Act['view']> {
    const { cake, x } = this.lane;
    return { title: 'Salim’s rickshaw', stats: [['To go', `${Math.max(0, Math.round((COURSE - x) / 10))} m`]], meters: [{ label: 'The cake', value: Math.round(cake) / 100, tone: cake > 50 ? 'good' : 'bad' }], hint: 'Up and down: change sides · Space: ring the bell · Right: faster' };
  }
}
