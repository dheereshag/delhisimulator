import type Phaser from 'phaser';
import { behindCurtain, frameAt, LASTS, LATHERING, PUFFS, SPIT, waterOn, type Bath as Kind } from '../../art/washing/acts.ts';
import { CURTAIN, smallCurtain, twinkle, washView } from '../../art/washing/views.ts';
import { STYLES } from '../../art/homes/interior.ts';
import { dwellingOf } from '../../art/homes/plan.ts';
import { H, W } from '../../art/mirror.ts';
import { rowsOf, signature, washingSprite } from '../../art/hero.ts';
import type { Cue } from '../../audio.ts';
import { minutesFor, washed, type WashId } from '../../hygiene.ts';
import { figureOf, type Figure } from '../../life/body.ts';
import { advanceMinutes } from '../../simulation.ts';
import { registerSprite } from '../../textures.ts';
import { directionOf, personFrame } from '../../walkers.ts';
import { Panel } from '../body/mirror.ts';
import { Dirt } from '../home/dirt.ts';
import type { Point, World } from '../world.ts';

/** Where he stands, measured from the corner of the washroom. Every washroom is laid out alike. */
const PLACES = { basin: { x: 50, y: 50 }, bath: { x: 20, y: 58 } } as const;
const CORNER = { x: 192, y: 96 } as const;
/** Pixels between his feet and the picture over his head. */
const OVERHEAD = 34;
const PICTURE = { w: W, h: H } as const;
/** What the numbers in the top right corner take up on the smallest screen. */
const CORNER_HUD = { w: 90, h: 24 } as const;
const WALK = 62;
/** Seconds between two pictures of him. */
const FRAME = 1 / 14;
const CARRIED = 4;
/** Before this the key is the one that chose it. */
const DEAF = 0.4;
const SKIP = ['KeyE', 'Space', 'Enter', 'Escape'];

interface Scene { id: WashId; kind: Kind; figure: Figure; tile: string; at: Point; t: number; painted: number; started: number; heard: number; done: Done }
/** Told whether he was in a hurry, so that whatever comes next can be as well. */
type Done = (hurried: boolean) => void;
interface Sound { every: number; cue: Cue; volume: number; rate?: number; on: (t: number) => boolean }

const between = (from: number, to: number) => (t: number): boolean => t >= from && t < to;
const minuteOf = (world: World): number => world.state.day * 1440 + world.state.minuteOfDay;

function soundsOf(id: WashId, kind: Kind): readonly Sound[] {
  if (id === 'brush') return [
    { every: 0.13, cue: 'scrub', volume: 0.09, on: between(0.4, SPIT.from - 0.1) }, { every: 9, cue: 'splash', volume: 0.05, rate: 1.5, on: t => t > SPIT.from + 0.2 },
    { every: 0.8, cue: 'pour', volume: 0.045, rate: 1.4, on: between(SPIT.from + 0.3, 4) },
  ];
  if (id === 'perfume') return PUFFS.map(at => ({ every: 9, cue: 'spray', volume: 0.12, on: t => t >= at }));
  const running: Sound = kind === 'head' ? { every: 1.15, cue: 'shower', volume: 0.1, on: t => waterOn(id as 'shower', kind, t) > 0.3 } :
    { every: 0.6, cue: 'splash', volume: 0.1, rate: 0.85, on: t => waterOn(id as 'shower', kind, t) > 0.3 };
  const lather: Sound = { every: 0.2, cue: 'scrub', volume: 0.06, rate: 0.6, on: between(LATHERING.from + 0.2, LATHERING.to) };
  return [running, { every: 9, cue: 'hum', volume: 0.07, on: t => t > 0.9 }, ...(id === 'shampoo' ? [lather] : [])];
}

/** One visit to the basin or behind the curtain: he walks there, does it, and the clock goes with him. */
export class Bath {
  private readonly world: World;
  private readonly panel: Panel;
  private readonly dirt: Dirt;
  private readonly man: Phaser.GameObjects.Image;
  private readonly cloth: Phaser.GameObjects.Image;
  private readonly stars: Phaser.GameObjects.Image[];
  private walking: { to: Point; clock: number; then: () => void } | null = null;
  private scene: Scene | null = null;
  private skipped = false;

  constructor(world: World) {
    const { scene } = world;
    this.world = world;
    this.panel = new Panel(scene);
    this.dirt = new Dirt(world);
    registerSprite(scene, 'wash-twinkle', twinkle);
    for (const kind of ['bucket', 'head'] as const) registerSprite(scene, 'wash-curtain-' + kind, smallCurtain(kind));
    this.man = scene.add.image(0, 0, 'shadow').setOrigin(0.5, 1).setVisible(false);
    this.cloth = scene.add.image(0, 0, 'shadow').setOrigin(0).setVisible(false);
    this.stars = [0, 1, 2].map(() => scene.add.image(0, 0, 'wash-twinkle', 0).setVisible(false));
    const { keyboard } = scene.input;
    keyboard!.on('keydown', this.hear);
    scene.events.once('shutdown', () => keyboard!.off('keydown', this.hear));
  }

  get busy(): boolean { return this.walking !== null || this.scene !== null; }

  private readonly hear = ({ code, repeat }: KeyboardEvent): void => {
    if (!repeat && this.scene && this.scene.t > DEAF && SKIP.includes(code)) this.skipped = true;
  };

  start(id: WashId, done: Done, hurried = false): void {
    if (this.busy) return;
    const home = dwellingOf(this.world.state.life.property.home);
    const corner = home?.washroom ?? CORNER;
    const place = behindCurtain(id) ? PLACES.bath : PLACES.basin;
    const at = { x: corner.x + place.x, y: corner.y + place.y };
    this.world.occupy(true);
    const begin = (): void => this.begin(id, home ? 'head' : 'bucket', home ? STYLES[home.home].tile : '', at, done);
    if (!hurried) return void (this.walking = { to: at, clock: 0, then: begin });
    this.stand(at);
    begin();
    this.skipped = true;
  }

  private begin(id: WashId, kind: Kind, tile: string, at: Point, done: Done): void {
    const { world, man } = this;
    const figure = { ...figureOf(world.state), tight: false };
    const key = `washing-${figure.outfit}-${signature(figure)}`;
    registerSprite(world.scene, key, washingSprite(figure));
    this.scene = { id, kind, figure, tile, at, t: 0, painted: -1, started: minuteOf(world), heard: 0, done };
    this.skipped = false;
    world.player.setVisible(false);
    man.setTexture(key, 0).setPosition(at.x, at.y).setDepth(at.y).setVisible(true);
    this.panel.open('wash-view', washView(figure, id, kind, tile, 0), this.above(at));
    if (behindCurtain(id)) this.hang(kind, at, figure);
  }

  /** Over his head, or beside him where that would cover the clock and the money. */
  private above({ x, y }: Point): Point {
    const view = this.world.scene.cameras.main.worldView;
    const crowded = y - OVERHEAD - PICTURE.h < view.y + CORNER_HUD.h && x + PICTURE.w / 2 > view.right - CORNER_HUD.w;
    return crowded ? { x: x - 24 - PICTURE.w / 2, y: y + 14 } : { x, y: y - OVERHEAD };
  }

  /** High enough for whoever is behind it. */
  private hang(kind: Kind, { x, y }: Point, figure: Figure): void {
    const top = y - 30 + rowsOf(figure, 0).top + 2;
    this.cloth.setTexture('wash-curtain-' + kind).setPosition(x - 15, top).setDepth(y + 1).setCrop(0, 0, 0, CURTAIN.h).setVisible(true);
    this.world.audio.cue('whoosh', { volume: 0.06, rate: 1.3 });
  }

  update(dt: number): void {
    if (this.walking) this.walk(this.walking, dt);
    else if (this.scene) this.play(this.scene, dt);
  }

  private interrupted(): boolean {
    const { state } = this.world;
    return state.incident !== null || state.phase !== 'exploring' || state.menu !== null;
  }

  private walk(walking: NonNullable<typeof this.walking>, dt: number): void {
    if (this.interrupted()) return this.drop();
    const { player } = this.world;
    const [dx, dy] = [walking.to.x - player.x, walking.to.y - player.y];
    const left = Math.hypot(dx, dy);
    const step = Math.min(left, WALK * dt);
    walking.clock += dt;
    if (left < 1 || walking.clock > 3) {
      this.stand(walking.to);
      this.walking = null;
      return walking.then();
    }
    this.stand({ x: player.x + dx / left * step, y: player.y + dy / left * step });
    player.setFrame(personFrame(directionOf(dx, dy), walking.clock));
  }

  private stand({ x, y }: Point): void {
    const { player } = this.world;
    (player.body as Phaser.Physics.Arcade.Body).reset(x, y);
    player.setDepth(y);
  }

  private play(scene: Scene, dt: number): void {
    const { player } = this.world;
    const lasts = LASTS[scene.id];
    if (this.interrupted() || Math.hypot(player.x - scene.at.x, player.y - scene.at.y) > CARRIED) return this.drop();
    const before = scene.t;
    scene.t = this.skipped ? lasts : Math.min(lasts, before + dt);
    if (scene.t >= lasts) return this.finish(scene);
    this.listen(scene, before);
    this.splash(scene, dt);
    this.draw(scene);
    this.pass(scene, Math.floor(scene.t / lasts * minutesFor(scene.id)));
  }

  private draw(scene: Scene): void {
    const { id, kind, figure, tile, t } = scene;
    this.man.setFrame(frameAt(id, kind, t));
    if (this.cloth.visible) this.cloth.setCrop(0, 0, Math.round(CURTAIN.w * Math.min(1, t / 0.3)), CURTAIN.h);
    if (t - scene.painted < FRAME) return;
    scene.painted = t;
    this.panel.paint(washView(figure, id, kind, tile, t));
  }

  /** Every sound comes back as often as it says for as long as it is on. */
  private listen({ id, kind, t }: Scene, before: number): void {
    for (const { every, cue, volume, rate, on } of soundsOf(id, kind)) {
      if (on(t) && (!on(before) || Math.floor(t / every) !== Math.floor(before / every))) this.world.audio.cue(cue, { volume, rate });
    }
  }

  private splash({ id, kind, at, t }: Scene, dt: number): void {
    const often = (perSecond: number): boolean => Math.random() < perSecond * dt;
    if (id === 'brush' && (t < 0.5 || t > SPIT.from) && often(26)) this.dirt.drip(at.x - 0.5 + Math.random(), at.y - 20);
    if (!behindCurtain(id)) return;
    if (waterOn(id as 'shower', kind, t) > 0.2 && often(40)) this.dirt.drip(at.x + Math.random() * 16 - 8, at.y - 26 + Math.random() * 6);
    if (often(9)) this.dirt.steam(at.x + Math.random() * 26 - 13, at.y - 22);
  }

  /** The clock may already have moved on its own. */
  private pass(scene: Scene, due: number): void {
    const behind = due - (minuteOf(this.world) - scene.started);
    if (behind > 0) this.world.apply(state => advanceMinutes(state, behind));
  }

  private finish(scene: Scene): void {
    const { world } = this;
    const spent = minuteOf(world) - scene.started;
    const hurried = this.skipped;
    this.clear();
    // The key that ended this must not start the next thing.
    world.scene.time.delayedCall(150, () => {
      world.occupy(false);
      if (this.interrupted()) return;
      const before = world.state;
      world.apply(state => washed(state, scene.id, Math.max(0, minutesFor(scene.id) - spent)));
      if (world.state === before || this.interrupted()) return;
      world.audio.cue('sparkler', { volume: 0.025, rate: 1.6 });
      scene.done(hurried);
    });
    this.twinkle(scene.at);
  }

  private twinkle({ x, y }: Point): void {
    const { time } = this.world.scene;
    for (const [i, star] of this.stars.entries()) {
      star.setPosition(x + [-9, 9, 5][i], y - [20, 13, 27][i]).setDepth(y + 2);
      [0, 1, 2, 0].forEach((frame, k) => time.delayedCall(i * 130 + k * 90, () => star.setFrame(frame).setVisible(true)));
      time.delayedCall(i * 130 + 360, () => star.setVisible(false));
    }
  }

  private clear(): void {
    this.scene = this.walking = null;
    this.panel.close();
    this.man.setVisible(false);
    this.cloth.setVisible(false);
    this.world.player.setVisible(true).setFrame(0);
  }

  /** Something has come between him and the soap. Nothing has been used up. */
  private drop(): void {
    this.clear();
    this.world.occupy(false);
  }
}
