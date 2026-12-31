import type Phaser from 'phaser';
import { ARRIVE, place, within } from '../../art/enclave/plan.ts';
import { compass, pointer } from '../../art/quests/board.ts';
import type { Tracked } from '../../bridge.ts';
import { GATEWAY } from '../../life/quests/firstDays.ts';
import { leading } from '../../life/quests/lines.ts';
import { inReach } from '../../life/quests/reach.ts';
import { resolveZone } from '../../map.ts';
import { PLACES, stageAt } from '../../places.ts';
import { registerSprite } from '../../textures.ts';
import type { ZoneId } from '../../types.ts';
import { DEPTH_AIR } from '../depth.ts';
import { covered, inLane, wayTo } from '../gig/way.ts';
import type { Point, World } from '../world.ts';

/** These draw their own way on the road. */
const OWN_ARROW = /^gig/;
/** Close enough to see it without help. */
const HERE = 30;
/** A corner this near counts as reached, so the arrow already points at the next one. */
const CORNER = 34;
/** Space the arrow at the edge leaves for the panels around the picture, in screen pixels. */
const EDGE = { x: 150, y: 110 } as const;
const LOOK = 0.25;

/**
 * `next` is the corner to make for and `then` is where the way goes from there. `door` is set where the thing itself is
 * behind it, so standing there is not the end of the way.
 */
interface Aim { target: Point; next: Point; then?: Point; door: boolean }

/**
 * An arrow over the thing he is looking for, and one at the edge that follows the streets as long as it is out of sight.
 * It listens to `world.track`, so whatever any feature puts on the list of objectives has an arrow for free, and only what
 * he can do from where he is gets as far as the screen.
 */
export class Guide {
  private readonly world: World;
  private readonly items = new Map<string, Tracked>();
  /** Writes to the list on the screen. */
  private readonly write: World['track'];
  private readonly shown = new Set<string>();
  private over: Phaser.GameObjects.Image | null = null;
  private edge: Phaser.GameObjects.Image | null = null;
  private aim: Aim | null = null;
  private wait = 0;
  private clock = 0;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(world: World) {
    this.world = world;
    this.write = world.track;
    world.track = (id, item) => {
      if (item) this.items.set(id, item);
      else this.items.delete(id);
      this.put(id, item);
    };
  }

  build(): void {
    const { scene } = this.world;
    registerSprite(scene, 'guide-over', pointer);
    registerSprite(scene, 'guide-edge', compass);
    this.over = scene.add.image(0, 0, 'guide-over', 0).setOrigin(0.5, 1).setDepth(DEPTH_AIR + 20).setVisible(false);
    this.edge = scene.add.image(0, 0, 'guide-edge', 0).setDepth(DEPTH_AIR + 20).setVisible(false);
  }

  destroy(): void {
    this.items.clear();
    this.shown.clear();
    this.over = this.edge = null;
  }

  private put(id: string, item: Tracked | null): void {
    const { player, state } = this.world;
    const seen = item && inReach(id, item, state, stageAt(player.x, player.y)) ? item : null;
    if (seen) this.shown.add(id);
    else this.shown.delete(id);
    this.write(id, seen);
  }

  /** He has gone somewhere, and other things are within reach. */
  private look(): void {
    const { player, state } = this.world;
    const here = stageAt(player.x, player.y);
    for (const [id, item] of this.items) if (inReach(id, item, state, here) !== this.shown.has(id)) this.put(id, item);
  }

  /** The first thing he has taken on decides, even if it has no place: two things at once are one too many. */
  private first(): Point | null {
    const top = leading([...this.items].filter(([id]) => this.shown.has(id)).map(([id, { order, offer, standing, target }]) => ({ id, order, offer, standing, target })));
    return !top || OWN_ARROW.test(top.id) ? null : top.target ?? null;
  }

  private aimAt(target: Point): Aim | null {
    const { player } = this.world;
    const from = { x: player.x, y: player.y };
    if (atHome(from)) return indoors(from, target);
    const gate = enclaveGate(from, target);
    if (gate) return aimAtGate(this.aimAt(gate));
    const [here, there] = [stageAt(from.x, from.y), stageAt(target.x, target.y)];
    if (!covered(from) || !covered(target)) return here === there ? { target, next: target, door: false } : null;
    const way = beyondTheRoad(wayTo(from, target));
    const corner = way.findIndex(({ x, y }, i) => i > 0 && Math.hypot(x - from.x, y - from.y) > CORNER);
    const next = way.at(corner) ?? target;
    const door = inLane(from) !== inLane(target);
    return { target: door ? way.at(-1)! : target, next, then: corner < 0 ? undefined : way[corner + 1], door };
  }

  update(dt: number): void {
    this.clock += dt;
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = LOOK;
      this.look();
      const target = this.first();
      this.aim = target && this.aimAt(target);
    }
    this.draw();
  }

  private draw(): void {
    const { over, edge, aim, world: { player, scene, free } } = this;
    if (!over || !edge) return;
    const near = !!aim && !aim.door && Math.hypot(aim.target.x - player.x, aim.target.y - player.y) < HERE;
    const shown = !!aim && free && !near;
    const { worldView } = scene.cameras.main;
    const { zoom } = scene.scale;
    const box = { x: worldView.x + EDGE.x / zoom, y: worldView.y + EDGE.y / zoom, right: worldView.right - EDGE.x / zoom, bottom: worldView.bottom - EDGE.y / zoom };
    const inView = shown && worldView.contains(aim.target.x, aim.target.y - 20);
    over.setVisible(inView);
    edge.setVisible(shown && !inView);
    if (!shown) return;
    const swing = this.still ? 0 : Math.sin(this.clock * 5) * 2;
    if (inView) return void over.setPosition(aim.target.x, aim.target.y - 32 + swing);
    const { next, then } = aim;
    // A corner that he can see is marked itself, with the way it turns.
    const turn = then && next.x > box.x && next.x < box.right && next.y > box.y && next.y < box.bottom ? then : null;
    const angle = turn ? Math.atan2(turn.y - next.y, turn.x - next.x) : Math.atan2(next.y - player.y, next.x - player.x);
    const { x, y } = turn ? next : edgePoint(box, player, angle);
    edge.setPosition(x + Math.cos(angle) * swing, y + Math.sin(angle) * swing).setRotation(angle);
  }
}

/** Where the road into Orchid Enclave leaves the city, and where it comes out behind the trees. */
const ENCLAVE = { outside: { x: 2176, y: PLACES.enclave.door.y }, inside: place(ARRIVE) } as const;

/** The end of the road between him and what he wants, when only one of them is in Orchid Enclave. */
function enclaveGate(from: Point, target: Point): Point | null {
  if (within(from) === within(target)) return null;
  return within(from) ? covered(target) ? ENCLAVE.inside : null : covered(from) ? ENCLAVE.outside : null;
}

const aimAtGate = (aim: Aim | null): Aim | null => aim && { ...aim, door: true };

/** Nearer to it than the place where the road passes by, he has left the road for good and is not sent back to it. */
function beyondTheRoad(way: Point[]): Point[] {
  const [from, to, exit] = [way[0], way.at(-1)!, way.at(-2)!];
  return Math.hypot(from.x - to.x, from.y - to.y) <= Math.hypot(exit.x - to.x, exit.y - to.y) ? [from, to] : way;
}

/** Room 11 and the passage in front of it. */
const atHome = ({ x, y }: Point): boolean => !stageAt(x, y) && ['room', 'corridor'].includes(resolveZone(x, y));

/** Just behind the door of Room 11, seen from the other side of it. */
const BEHIND_THE_DOOR: Partial<Record<ZoneId, Point>> = { room: { x: 104, y: 150 }, corridor: { x: 104, y: 192 } };

/** From his room every way leads through its door and the gate, unless what he wants is in there with him. */
function indoors(from: Point, target: Point): Aim {
  const goal = atHome(target) ? target : GATEWAY;
  const room = resolveZone(goal.x, goal.y);
  const next = resolveZone(from.x, from.y) === room ? goal : BEHIND_THE_DOOR[room]!;
  return { target: next, next, door: next !== target };
}

/** Where a line from him in this direction leaves the box. */
function edgePoint(box: { x: number; y: number; right: number; bottom: number }, { x, y }: Point, angle: number): Point {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const reach = Math.min(
    Math.abs(cos) < 1e-6 ? Infinity : ((cos > 0 ? box.right : box.x) - x) / cos,
    Math.abs(sin) < 1e-6 ? Infinity : ((sin > 0 ? box.bottom : box.y) - y) / sin,
  );
  return { x: x + cos * Math.max(24, reach), y: y + sin * Math.max(24, reach) };
}
