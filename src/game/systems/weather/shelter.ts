import Phaser from 'phaser';
import type { Rect } from '../../map.ts';
import { airAt, VIADUCT, type StageId } from '../../places.ts';
import { inCar } from '../../life/garage.ts';
import { patchLife } from '../../life/index.ts';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../../config.ts';
import type { World } from '../world.ts';
import type { Climate, Part } from './climate.ts';
import { between, Flock, inside } from './flock.ts';

/** Measured from the feet of each prop: the edge that drips, and the dry ground below the roof. */
interface Roof { left: number; right: number; edge: number; dry: Rect }

const AWNING: Roof = { left: -46, right: 28, edge: -27, dry: [-48, -4, 80, 18] };
const ROOFS: Record<string, Roof> = {
  'shop-general': AWNING, 'shop-sweets': AWNING, 'shop-tailor': AWNING,
  'bus-stop': { left: -26, right: 26, edge: -27, dry: [-28, -8, 56, 18] },
  'tea-stall': { left: -16, right: 16, edge: -25, dry: [-20, -6, 40, 16] },
  'petrol-canopy': { left: -85, right: 85, edge: -52, dry: [-82, -50, 164, 60] },
};
const SHADY = /^(tree|neem|peepal|gulmohar|amaltas|banyan)/;
/** How far the shade reaches, as a share of the crown's width. */
const CROWN = { x: 0.42, y: 0.24 } as const;

/** Props from the map have a texture each; the landmarks share one, with the name in the frame. */
const nameOf = ({ texture, frame }: Phaser.GameObjects.Image): string => texture.key === 'city' ? String(frame.name) : texture.key;

const DRIPS = 34;

interface Eave { x0: number; x1: number; y: number; ground: number }
interface Drip { x: number; y: number; speed: number; ground: number }

/** Roofs keep rain and sun off him and go on dripping long after the shower. Trees only help against the sun. */
export class Shelter implements Part {
  private readonly world: World;
  private readonly eaves: Eave[] = [];
  private readonly dry: Rect[] = [[0, VIADUCT.top, WORLD_WIDTH, VIADUCT.bottom - VIADUCT.top]];
  private readonly trees: Phaser.GameObjects.Image[] = [];
  private readonly drips: Drip[] = Array.from({ length: DRIPS }, () => ({ x: 0, y: 1, speed: 0, ground: 0 }));
  private readonly flock: Flock;
  private checkIn = 0;
  /** The stage everything was last looked up for. */
  private seen: StageId | null | undefined;

  constructor(world: World) {
    this.world = world;
    this.flock = new Flock(world.scene, DRIPS, WORLD_HEIGHT);
  }

  /** On the first frame rather than at the start, because other systems plant trees too, and again wherever a stage has been painted. */
  private look(): void {
    this.eaves.length = this.trees.length = 0;
    this.dry.length = 1;
    for (const child of this.world.scene.children.list) {
      if (!(child instanceof Phaser.GameObjects.Image)) continue;
      const { x, y } = child;
      const name = nameOf(child);
      const roof = ROOFS[name.replace(/-shut$/, '')];
      if (SHADY.test(name)) this.trees.push(child);
      if (!roof) continue;
      const [dx, dy, w, h] = roof.dry;
      this.dry.push([x + dx, y + dy, w, h]);
      this.eaves.push({ x0: x + roof.left, x1: x + roof.right, y: y + roof.edge, ground: y + 1 });
    }
  }

  /** Is this point out of the rain? */
  roofed(x: number, y: number): boolean {
    return this.dry.some(([left, top, w, h]) => x >= left && x <= left + w && y >= top && y <= top + h);
  }

  private shaded(x: number, y: number): boolean {
    return this.trees.some(tree => Math.abs(tree.x - x) < tree.width * CROWN.x && Math.abs(tree.y - y) < tree.width * CROWN.y);
  }

  update(dt: number, climate: Climate): void {
    if (this.seen !== climate.stage) {
      this.seen = climate.stage;
      this.look();
    }
    this.flock.setVisible(climate.outdoors);
    this.checkIn -= dt;
    if (this.checkIn <= 0) {
      this.checkIn = 0.4;
      this.notice(climate);
    }
    if (climate.outdoors) this.drip(dt, climate);
  }

  private notice({ outdoors, sky }: Climate): void {
    const { player, state } = this.world;
    const covered = outdoors && ((state.riding && inCar(state)) || this.roofed(player.x, player.y) || (sky.rain < 0.15 && this.shaded(player.x, player.y)));
    const away = state.zone === 'street' && !outdoors;
    const { comfort } = state.life;
    const air = airAt(player.x, player.y);
    if (covered === comfort.covered && away === comfort.away && air === comfort.air) return;
    this.world.apply(before => patchLife(before, 'comfort', { covered, away, air }));
  }

  /** Steady while it rains, slower and slower after it has stopped. */
  private drip(dt: number, { sky, view }: Climate): void {
    const rate = sky.rain > 0.1 ? 0.25 + sky.rain * 0.5 : Math.max(0, sky.puddles - 0.15) * 0.35;
    const near = this.eaves.filter(({ x0, x1, y }) => inside(view, (x0 + x1) / 2, y, 90));
    this.drips.forEach((drip, i) => {
      if (drip.speed > 0) {
        drip.speed += 420 * dt;
        drip.y += drip.speed * dt;
        if (drip.y < drip.ground) return this.flock.show(i, 'spray/0', drip.x, drip.y, 0.8);
        drip.speed = 0;
        this.flock.show(i, 'splash/0', drip.x, drip.ground, 0.8);
      } else if (near.length && Math.random() < rate * dt * 4) this.letGo(drip, near[Math.floor(Math.random() * near.length)]);
      else this.flock.hide(i);
    });
  }

  /** Water gathers at the scallops of the cloth. */
  private letGo(drip: Drip, { x0, x1, y, ground }: Eave): void {
    Object.assign(drip, { x: x0 + 2 + Math.round(between(0, x1 - x0 - 4) / 5) * 5, y, ground: ground + between(-2, 3), speed: 1 });
  }
}
