import type Phaser from 'phaser';
import { SLAB } from '../../art/country/ground.ts';
import { farmhouse, HOUSE_SIZE } from '../../art/country/farmhouse.ts';
import { WIRES } from '../../art/country/layout.ts';
import { BANKS, HOLES, HOUSE, HOUSE_WALL, LANE_DOWN, NARROW, OLD_ROAD, place, placeRect, roadworks, SMALL_HOLES, SPOTS, VILLAGE_ROAD, WIDE } from '../../art/country/plan.ts';
import { INK } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';
import { farmOf } from '../../life/farm.ts';
import { HOUSE_STAGES } from '../../life/farm/house.ts';
import { mended, roadStep } from '../../life/farm/road.ts';
import type { SimState } from '../../types.ts';
import { puddles } from '../../weather.ts';
import { DEPTH_CEILING, DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import { Fields } from './fields.ts';
import { occasions } from './occasions.ts';
import { FLAT, GROUND, PIECES } from './painter.ts';
import { Props } from './props.ts';

type Image = Phaser.GameObjects.Image;

const HOUSE_KEY = 'country-house';
const HOUSE_LIT = 'country-house-lit';
/** Rain that is still lying about after it has stopped. */
const WET = 0.12;

/** What the farmhouse is drawn from today. */
function houseOf(state: SimState): Parameters<typeof farmhouse>[0] {
  const { built, work, look, name } = farmOf(state).house;
  const share = work ? 1 - Math.max(0, work.readyOn - state.day) / (HOUSE_STAGES[work.stage - 1].days + 1) : 0;
  return { built, rising: work ? Math.max(0.15, share) : 0, look, name };
}

/** The ground, whatever stands on it, and the one road that keeps changing. */
export class Stage {
  readonly props: Props;
  readonly fields: Fields;
  private readonly scene: Phaser.Scene;
  private readonly bodies: Phaser.Physics.Arcade.StaticBody[] = [];
  private readonly holes: Array<{ image: Image; name: string; village: boolean }> = [];
  private tarmac: Image[] = [];
  /** The new road behind the roller, a slab at a time. */
  private rolled: Image[] = [];
  private laid = '';
  /** Where the minister's tar has been walked through again. */
  private worn: readonly { x: number; y: number }[] = [];
  private readonly house: Image;
  private readonly houseLit: Image;
  private houseWall: Phaser.Physics.Arcade.StaticBody | null = null;
  private drawn = '';
  /** Nothing on wheels comes into the villages while this is set. */
  closed = false;

  constructor(private readonly world: World) {
    this.scene = world.scene;
    const { x, y } = place({ x: 0, y: 0 });
    this.scene.add.image(x, y, GROUND).setOrigin(0).setDepth(0.5);
    for (const rect of BANKS) this.bodies.push(world.addWall(placeRect(rect)));
    this.props = new Props(world);
    this.fields = new Fields(world);
    this.digHoles();
    this.hangWires();
    this.house = this.houseImage(HOUSE_KEY);
    this.houseLit = this.houseImage(HOUSE_LIT).setDepth(DEPTH_GLOW).setAlpha(0);
    this.refresh();
  }

  // --- The road ---

  private digHoles(): void {
    const dig = (name: string, spot: { x: number; y: number }, village: boolean): void => {
      const at = place(spot);
      this.holes.push({ name, village, image: this.scene.add.image(at.x, at.y, FLAT, name + ':0').setDepth(1.5) });
    };
    for (const hole of HOLES) dig('hole-' + hole.id, hole, true);
    for (const spot of SMALL_HOLES) dig('dent', spot, spot.y > OLD_ROAD.y + WIDE);
  }

  private slab(name: string, x: number, y: number): Image {
    const at = place({ x, y });
    return this.scene.add.image(at.x, at.y, FLAT, name + ':0').setOrigin(0).setDepth(1.2);
  }

  /** The minister's day of tar covers only as much as the minister was going to see. The real one is tipped out loose, and waits for the roller. */
  private layRoad(): void {
    const { state } = this.world;
    const step = roadStep(state);
    const kind = mended(state) ? 'fresh' : step === 'tar' || step === 'tape' ? 'thin' : step === 'roller' ? 'loose' : '';
    roadworks.mended = kind === 'fresh';
    if (kind === this.laid) return;
    this.laid = kind;
    for (const image of [...this.tarmac, ...this.rolled]) image.destroy();
    [this.tarmac, this.rolled] = [[], []];
    if (!kind) return;
    const [from, to] = kind === 'thin' ? [SPOTS.council.x - 90, LANE_DOWN.x + NARROW] : [VILLAGE_ROAD.from, VILLAGE_ROAD.to];
    for (let x = from; x < to; x += SLAB) this.tarmac.push(this.slab(kind === 'fresh' ? kind : 'thin', x, VILLAGE_ROAD.y - NARROW).setCrop(0, 0, Math.min(SLAB, to - x), NARROW * 2));
    if (kind === 'fresh') for (let y = OLD_ROAD.y + WIDE; y < VILLAGE_ROAD.y - NARROW; y += SLAB) this.tarmac.push(this.slab('fresh-down', LANE_DOWN.x - NARROW, y).setCrop(0, 0, NARROW * 2, Math.min(SLAB, VILLAGE_ROAD.y - NARROW - y)));
  }

  /** The new road grows behind the roller, from the east end. Null takes it up again. */
  layBehind(x: number | null): void {
    if (x === null) {
      this.laid = '-';
      return this.layRoad();
    }
    const next = VILLAGE_ROAD.to - (this.rolled.length + 1) * SLAB;
    if (next < x) return;
    this.rolled.push(this.slab('fresh', next, VILLAGE_ROAD.y - NARROW));
  }

  /** The holes at these places are back. */
  wearThrough(spots: readonly { x: number; y: number }[]): void {
    this.worn = spots.map(place);
    this.showHoles();
  }

  /** Under tar, whether the minister's or the roller's. His did not outlast his visit. */
  private filled({ x, y }: Image): boolean {
    if (this.laid === 'thin') return roadStep(this.world.state) === 'tar' && !this.worn.some(spot => Math.hypot(spot.x - x, spot.y - y) < 12);
    return this.laid !== '';
  }

  private showHoles(): void {
    const { day, minuteOfDay } = this.world.state;
    const wet = puddles(day, minuteOfDay) > WET ? '-wet:0' : ':0';
    for (const { image, name, village } of this.holes) image.setFrame(name + wet).setVisible(!village || !this.filled(image));
  }

  private hangWires(): void {
    const wires = this.scene.add.graphics().setDepth(DEPTH_CEILING).lineStyle(1, parseInt(INK.slice(1), 16), 0.45);
    for (const [from, to] of WIRES) for (const lift of [0, 14]) {
      const [a, b] = [place({ x: from[0], y: from[1] + lift }), place({ x: to[0], y: to[1] + lift })];
      wires.beginPath().moveTo(a.x, a.y);
      for (let t = 0.04; t <= 1.001; t += 0.04) wires.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + 90 * t * (1 - t));
      wires.strokePath();
    }
  }

  // --- The house ---

  private houseImage(key: string): Image {
    if (!this.scene.textures.exists(key)) this.scene.textures.createCanvas(key, HOUSE_SIZE.w, HOUSE_SIZE.h);
    const at = place(HOUSE);
    return this.scene.add.image(at.x, at.y, key).setOrigin(0.5, 1).setDepth(at.y);
  }

  private drawHouse(): void {
    const now = houseOf(this.world.state);
    if (JSON.stringify(now) === this.drawn) return;
    this.drawn = JSON.stringify(now);
    const piece = farmhouse(now);
    const [day, lit] = [new Pix(HOUSE_SIZE.w, HOUSE_SIZE.h), new Pix(HOUSE_SIZE.w, HOUSE_SIZE.h)];
    piece.draw(day, 0);
    day.outline();
    piece.lit!(lit);
    for (const [key, { data, w, h }] of [[HOUSE_KEY, day], [HOUSE_LIT, lit]] as const) {
      const texture = this.scene.textures.get(key) as Phaser.Textures.CanvasTexture;
      texture.getContext().putImageData(new ImageData(data, w, h), 0, 0);
      texture.refresh();
    }
    const stands = now.built >= 3 || (now.built === 2 && now.rising > 0);
    if (stands && !this.houseWall) this.houseWall = this.world.addWall(placeRect(HOUSE_WALL));
    if (!stands && this.houseWall) {
      this.world.removeWall(this.houseWall);
      this.houseWall = null;
    }
  }

  // --- Every day, every hour, every frame ---

  refresh(): void {
    this.props.show(occasions(this.world.state));
    this.layRoad();
    this.showHoles();
    this.drawHouse();
    this.fields.grow();
  }

  light(power: number): void {
    this.props.light(power);
    this.houseLit.setAlpha(power);
  }

  update(dt: number): void {
    this.props.update(dt);
    this.fields.update(dt);
    this.hideBehindHouse(dt);
  }

  private hideBehindHouse(dt: number): void {
    const { x, y } = this.world.player;
    const { built } = farmOf(this.world.state).house;
    const tall = built >= 5 ? 130 : built >= 3 ? 74 : 0;
    const behind = y < this.house.y && y > this.house.y - tall && Math.abs(x - this.house.x) < HOUSE_SIZE.w / 2 - 6;
    const goal = behind ? 0.4 : 1;
    if (this.house.alpha !== goal) this.house.setAlpha(Math.abs(goal - this.house.alpha) < 0.03 ? goal : this.house.alpha + (goal - this.house.alpha) * Math.min(1, dt * 10));
  }

  destroy(): void {
    for (const body of this.bodies) this.world.removeWall(body);
    if (this.houseWall) this.world.removeWall(this.houseWall);
    this.props.destroy();
  }

  /** Bricks, a tarpaulin or a stone, wherever the work is today. */
  piece(name: string, spot: { x: number; y: number }): Image {
    const at = place(spot);
    return this.scene.add.image(at.x, at.y, PIECES, name + ':0').setOrigin(0.5, 1).setDepth(at.y);
  }
}
