import type Phaser from 'phaser';
import { place as country } from '../../art/country/plan.ts';
import { place as gali } from '../../art/gali/plan.ts';
import { steps } from '../../city/paths.ts';
import type { Tracked } from '../../bridge.ts';
import { changeOfPace, type Going } from '../../life/missions/verbs.ts';
import { surfaceAt } from '../../surface.ts';
import type { Way } from '../gali/handwork.ts';
import type { Point, World } from '../world.ts';
import type { Prop, Run } from './run.ts';

export const lane = (x: number, y: number): Point => gali({ x, y });
export const village = (x: number, y: number): Point => country({ x, y });

/** Something in his hands, on his head or on the back seat, for as long as the beat lasts. */
export function carry(run: Run, key: string, art: string, { lift = 17, frame = 0 }: { lift?: number; frame?: number } = {}): Phaser.GameObjects.Image {
  const { player } = run.world;
  const image = run.put(key, art, player, { frame });
  run.carried.add(key);
  const place = (): void => {
    const high = run.world.state.riding ? lift - 3 : lift;
    image.setPosition(Math.round(player.x), Math.round(player.y - high)).setDepth(player.depth + 0.3).setVisible(player.visible);
  };
  place();
  run.every(place);
  return image;
}

/** Some things cannot be done from a saddle. Whoever comes this near on two wheels gets off. */
export function onFoot(run: Run, at: Point, reach: number, words: string): void {
  run.every(() => {
    const { state, player } = run.world;
    if (!(state.riding || state.pushing) || Math.hypot(player.x - at.x, player.y - at.y) > reach) return;
    run.world.dismount();
    run.world.speak(words, 2200);
  });
}

/** How his pace changes from one frame to the next, in pixels a second. */
export function pace({ world }: Run): () => Point {
  const going = (): Going => {
    const { player, state } = world;
    const { x: vx, y: vy } = player.body!.velocity;
    return { x: player.x, y: player.y, vx, vy, saddled: state.riding || state.pushing, at: world.scene.time.now };
  };
  let before = going();
  return () => {
    const now = going();
    const change = changeOfPace(before, now);
    before = now;
    return change;
  };
}

/** Hears each press once: which way, or E. The key that is already down when it starts does not count. */
export function presses(run: Run): () => Way | 'e' | null {
  const { a, d, left, right, e } = run.keys;
  const down = { left: true, right: true, e: true };
  return () => {
    const now = { left: a.isDown || left.isDown, right: d.isDown || right.isDown, e: e.isDown };
    const fresh = (['left', 'right', 'e'] as const).find(one => now[one] && !down[one]) ?? null;
    Object.assign(down, now);
    return fresh;
  };
}

const [STRIDE, FARTHEST] = [12, 220] as const;
/** The longest way straight ahead that goes neither through anything solid nor along a road. Sideways is best, where he can be watched going. */
export function wayOut({ walls }: World, from: Point): Point {
  const solid = walls.getChildren().map(({ body }) => body as Phaser.Physics.Arcade.StaticBody).filter(({ enable, left, right, top, bottom }) =>
    // Whatever he has been leaning on does not hold him.
    enable && !(from.x > left - 5 && from.x < right + 5 && from.y > top - 3 && from.y < bottom + 3));
  const blocked = ({ x, y }: Point): boolean => surfaceAt(x, y) === 'road' || solid.some(({ left, right, top, bottom }) => x > left - 5 && x < right + 5 && y > top - 3 && y < bottom + 3);
  const ends = Array.from({ length: 16 }, (_, i) => {
    const [dx, dy] = [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)];
    const at = (far: number): Point => ({ x: from.x + dx * far, y: from.y + dy * far });
    let far = 0;
    while (far < FARTHEST && !blocked(at(far + STRIDE))) far += STRIDE;
    return { ...at(far), worth: far * (0.7 + 0.3 * Math.abs(dx)) };
  });
  return ends.reduce((best, end) => end.worth > best.worth ? end : best);
}

const [INK, PAPER] = [0x1d1719, 0xfff6e2];
/** Bars over somebody's head, one under the other. */
export function bars(run: Run, at: Point, values: ReadonlyArray<readonly [share: number, color: number]>, width = 38): void {
  const pen = run.draw();
  values.forEach(([share, color], i) => {
    const [x, y] = [Math.round(at.x - width / 2), Math.round(at.y) + i * 7];
    pen.fillStyle(INK).fillRect(x - 1, y - 1, width + 2, 6).fillStyle(PAPER, 0.25).fillRect(x, y, width, 4)
      .fillStyle(color).fillRect(x, y, Math.round(width * Math.max(0, Math.min(1, share))), 4);
  });
}
export const [GREEN, RED, BLUE, GOLD] = [0x7fc06a, 0xe0583f, 0x5aa0d0, 0xf0c04a];

/** A row of the same thing, each at its own place. */
export const row = (run: Run, key: string, art: string, places: readonly Point[], prop: Prop = {}): void =>
  places.forEach((at, i) => void run.put(key + i, art, at, prop));

/** A small leap for joy, or for anybody else who can see it. */
export function hop(run: Run, who: string): void {
  const actor = run.people[who];
  run.world.scene.tweens.add({ targets: actor, lift: 7, duration: 130, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
}

export const spread = <T>(items: readonly T[], seed: number): T[] => {
  const left = [...items];
  return Array.from(items, (_, i) => left.splice(Math.floor(Math.abs(Math.sin(seed * 12.9 + i * 78.2)) * 43758.5 % 1 * left.length), 1)[0]);
};

/** One line in the corner of the screen, written again only when it says something new. */
export function tracker(world: World, id: string): (item: Tracked | null) => void {
  let shown = '';
  return item => {
    const now = JSON.stringify(item);
    if (now !== shown) world.track(id, item);
    shown = now;
  };
}

/** Nobody hides behind a dustbin. */
const HOUSE = 24;
/** People see across a road and over a cart, but not through a house. */
export function inSight({ walls }: World, a: Point, b: Point): boolean {
  const houses = walls.getChildren().map(({ body }) => body as Phaser.Physics.Arcade.StaticBody).filter(({ enable, width, height }) => enable && Math.min(width, height) >= HOUSE);
  return steps(a, b, 8).every(({ x, y }) => !houses.some(({ left, right, top, bottom }) => x > left && x < right && y > top && y < bottom));
}
