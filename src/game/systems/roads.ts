import Phaser from 'phaser';
import { breaker } from '../art/roadside.ts';
import { vehicles } from '../art/vehicles.ts';
import { headingFrame, endOf } from '../art/voxel.ts';
import { WORLD_HEIGHT } from '../config.ts';
import { contactOf, type Contact, type Rider } from '../contact.ts';
import { BUBBLE, halves, KINDS, type Obstacle, type Vehicle } from '../drivers.ts';
import { inCar } from '../life/garage.ts';
import { lightAt } from '../light.ts';
import { showOff } from '../life/stunts.ts';
import { speedOf } from '../riding.ts';
import { brushedLine, driverName, heldUpLine, hitLine, HORNS } from '../roadTalk.ts';
import { BREAKERS, surfaceAt } from '../surface.ts';
import { registerSprite, registerTurntable } from '../textures.ts';
import { skyAt } from '../weather.ts';
import { pedestrians } from './bystanders.ts';
import { DEPTH_GLOW } from './depth.ts';
import type { System, World } from './world.ts';

type Image = Phaser.GameObjects.Image;

/** What one vehicle is drawn with. Whoever is in view borrows a set each frame. */
interface Rig { body: Image; shadow: Image; beam: Image; tail: Image }

const HEADINGS = 32;
/** Kinds that carry a lamp, and how high above the road. */
const LAMPS: Partial<Record<Vehicle['kind'], number>> = { car: 7, auto: 8, motorbike: 9, bus: 8, truck: 8, rickshaw: 9 };
/** Closer than this, at speed and without touching, is a story to tell. */
const CLOSE_SHAVE = 10;
const SHAVE_SPEED = 130;
/** Seconds in which another one counts as the same streak. */
const STREAK = 5;

const between = (low: number, high: number): number => low + Math.random() * (high - low);

/** Everybody else on the road. */
export function createRoads(world: World): System {
  const { scene, traffic } = world;
  let rigs: Rig[] = [];
  let unpainted = Object.keys(vehicles);
  let living: Image[] = [];
  let [lookIn, lamps, clock] = [0, 0, 0];
  let [quietFor, waited] = [0, 0];
  let [streak, streakLeft] = [0, 0];
  let last = { x: 0, y: 0 };
  const me: Obstacle & Rider = { x: 0, y: 0, vx: 0, vy: 0, width: 12, heading: 0, long: 4, wide: 4 };
  /** Where each neighbour was, from behind to ahead, and whether he has touched it lately. */
  const beside = new Map<number, { along: number; gap: number; touched: number }>();

  // --- Drawing ---

  function layBreakers(): void {
    for (const { x, y, along } of BREAKERS) {
      const key = 'breaker-' + along.toFixed(2);
      registerSprite(scene, key, breaker(along));
      scene.add.image(x, y, key).setDepth(2);
    }
  }

  function rig(i: number): Rig {
    const glow = (key: string): Image => scene.add.image(0, 0, key).setDepth(DEPTH_GLOW).setBlendMode(Phaser.BlendModes.ADD);
    return rigs[i] ??= {
      shadow: scene.add.image(0, 0, 'shadow').setDepth(3).setAlpha(0.7), body: scene.add.image(0, 0, 'shadow'),
      beam: glow('beam').setOrigin(0, 0.5), tail: glow('tail'),
    };
  }

  /** One texture a frame, so that arriving in the street does not stutter. */
  function paintNext(): void {
    const key = unpainted.pop();
    if (key) registerTurntable(scene, key, vehicles[key]);
  }

  /** Engines shake, carts creak along, and everybody hops over a hump. */
  function pose(v: Vehicle): { step: number; lift: number } {
    const step = v.kind === 'cart' && Math.floor(v.s / 7) % 2 ? HEADINGS : 0;
    const idling = v.speed < 6 && (v.kind === 'auto' || v.kind === 'truck');
    const hump = v.speed > 20 && BREAKERS.some(({ x, y }) => Math.hypot(x - v.x, y - v.y) < 30 + halves(v)[0] / 2 && Math.abs(Math.sin(v.s / 9)) > 0.5);
    return { step, lift: hump ? 1 : idling ? Math.floor(clock * 13 + v.id) % 2 : 0 };
  }

  function draw(v: Vehicle, { body, shadow, beam, tail }: Rig): void {
    const { x, y, heading } = v;
    const [half, wide] = halves(v);
    const { step, lift } = pose(v);
    const [noseX, noseY] = endOf(heading, KINDS[v.kind].length / 2 - 1);
    // Pointing the nose a little into a lane change makes it look steered.
    const nose = heading + Math.max(-0.2, Math.min(0.2, ((v.passing ?? v.home) - v.side) * 0.02));
    body.setTexture(`vehicle-${v.kind}-${v.paint}`, step + headingFrame(nose, HEADINGS)).setPosition(x, y - lift).setDepth(y).setVisible(true);
    shadow.setPosition(x, y + 1).setRotation(heading).setDisplaySize(half * 2 + 8, wide * 2 + 7).setVisible(true);
    const lamp = LAMPS[v.kind] ?? 0;
    beam.setPosition(x + noseX, y + noseY - lamp).setRotation(heading).setAlpha(0.72 * lamps).setVisible(lamp > 0 && lamps > 0.03);
    tail.setPosition(x - noseX, y - noseY - lamp).setAlpha(v.braking ? 0.95 : lamps * 0.4).setVisible(lamp > 0 && Math.sin(heading) < 0.6);
  }

  function hide(from: number): void {
    for (const { body, shadow, beam, tail } of rigs.slice(from)) for (const part of [body, shadow, beam, tail]) part.setVisible(false);
  }

  function drawAll({ x, y, width, height }: Phaser.Geom.Rectangle): void {
    const seen = traffic.vehicles.filter(v => v.x > x - 70 && v.x < x + width + 70 && v.y > y - 50 && v.y < y + height + 70 &&
      scene.textures.exists(`vehicle-${v.kind}-${v.paint}`));
    seen.forEach((v, i) => draw(v, rig(i)));
    hide(seen.length);
  }

  // --- What the drivers see ---

  function lookAround(): void {
    const { player } = world;
    living = pedestrians(scene).filter(({ x, y }) =>
      Math.abs(x - player.x) < 520 && Math.abs(y - player.y) < 520 && surfaceAt(x, y) === 'road');
  }

  function lookAtMe(): void {
    const { player, state: { riding, pushing }, motion } = world;
    const { velocity } = player.body!;
    const wheels = riding || pushing;
    const car = riding && inCar(world.state);
    Object.assign(me, {
      x: player.x, y: riding ? player.y : player.y - 2, vx: velocity.x, vy: velocity.y, width: wheels ? 24 : 12,
      heading: motion.heading, long: car ? 21 : wheels ? 12 : 4, wide: car ? 9 : 4,
    });
  }

  function obstacles(): Obstacle[] {
    const { player, scooter } = world;
    const all: Obstacle[] = living.filter(({ active, visible }) => active && visible);
    if (player.visible && surfaceAt(me.x, me.y) === 'road') all.push(me);
    if (scooter.visible && surfaceAt(scooter.x, scooter.y) === 'road') all.push({ x: scooter.x, y: scooter.y, width: 24 });
    return all;
  }

  // --- Voices ---

  function sound(v: Vehicle): void {
    const away = Math.hypot(v.x - me.x, v.y - me.y);
    if (away > 360) return;
    const { sounds, rate, volume } = HORNS[v.kind];
    const near = 1 - away / 400;
    if (v.kind === 'bicycle') world.audio.cue('bell', { volume: volume * near, rate: 1.6 });
    else world.audio.playHonk(rate * between(0.96, 1.04), volume * near);
    if (away < 190 && (v.behind === me || Math.random() < 0.3)) world.float(sounds[Math.floor(Math.random() * sounds.length)], 'info', v);
  }

  function say(v: Vehicle, words: string, quiet = 5): void {
    if (quietFor > 0) return;
    quietFor = quiet;
    world.shout(words, v, driverName(v.kind, v.paint));
  }

  /** Whoever has waited behind him for a while has something to say about it. */
  function impatience(dt: number): void {
    const stuck = traffic.vehicles.find(v => v.behind === me && v.speed < 8 && v.kind !== 'cart');
    waited = stuck ? waited + dt : 0;
    if (!stuck || waited < 2.4) return;
    waited = -4;
    if (world.free && !world.state.speech) say(stuck, heldUpLine(Math.random()), 9);
  }

  // --- Meeting him ---

  function hit(v: Vehicle, { nx, ny, gap, closing }: Contact): void {
    const { player } = world;
    player.setPosition(player.x - nx * gap, player.y - ny * gap);
    if (closing <= 0) return;
    const nudge = beside.get(v.id)!;
    const fresh = clock - nudge.touched > 1.5;
    nudge.touched = clock;
    v.stunned = Math.max(v.stunned, 0.35 + closing / 160);
    if (!world.state.riding) return;
    const fell = world.knock(nx, ny, closing);
    if (!fresh) return;
    world.audio.cue(closing > 150 ? 'crash' : 'clank', { volume: 0.05 + Math.min(0.12, closing / 2500), rate: between(0.9, 1.1) });
    if (closing > 45 || fell) say(v, hitLine(v.kind, Math.random()), 2);
  }

  /** Slipping past with a coat of paint to spare. */
  function shave(v: Vehicle): void {
    streak = streakLeft > 0 ? streak + 1 : 1;
    streakLeft = STREAK;
    scene.events.emit('ride:near');
    world.apply(state => showOff(state, Math.min(4, streak), 1));
    world.float(streak === 1 ? 'Phew' : `Phew ×${streak}`, streak > 2 ? 'gold' : 'good');
    world.audio.cue('whoosh', { volume: 0.07, rate: 1 + 0.08 * Math.min(6, streak) });
    if (Math.random() < 0.3) say(v, brushedLine(Math.random()), 7);
  }

  function meet(v: Vehicle): void {
    const contact = contactOf(v, me);
    const { along, gap, passing } = contact;
    const before = beside.get(v.id);
    const now = { along, gap: before && Math.sign(before.along) === Math.sign(along) ? Math.min(gap, before.gap) : gap, touched: before?.touched ?? -9 };
    beside.set(v.id, now);
    if (gap < 0) return hit(v, contact);
    const passed = before && Math.sign(before.along) !== Math.sign(along) && Math.abs(along - before.along) < 60;
    const daring = world.state.riding && passing > SHAVE_SPEED && speedOf(world.motion) > SHAVE_SPEED && v.speed > 25;
    if (passed && daring && gap < CLOSE_SHAVE && clock - now.touched > 1.5) shave(v);
  }

  function meetAll(): void {
    if (!world.free || !world.player.visible) return beside.clear();
    for (const v of traffic.vehicles) {
      const near = Math.abs(v.x - me.x) < KINDS[v.kind].length / 2 + 45 && Math.abs(v.y - me.y) < KINDS[v.kind].length / 4 + 45;
      if (near) meet(v);
      else beside.delete(v.id);
      if (world.state.incident) return;
    }
  }

  // --- The day ---

  const sight = (): Parameters<typeof traffic.update>[1] => {
    const { x, y, width, height } = scene.cameras.main.worldView;
    return { minute: world.state.minuteOfDay, focus: me, view: { x, y, width, height }, signals: world.signals, obstacles: obstacles() };
  };

  function restart(): void {
    traffic.vehicles.length = 0;
    beside.clear();
    traffic.fill(sight());
  }

  /** The city goes on without him while he is on a day trip. */
  const elsewhere = (): boolean => world.player.y > WORLD_HEIGHT;

  return {
    create(): void {
      layBreakers();
      lookAtMe();
    },
    update(dt): void {
      clock += dt;
      quietFor -= dt;
      if ((streakLeft -= dt) <= 0) streak = 0;
      paintNext();
      if (elsewhere()) return hide(0);
      if ((lookIn -= dt) <= 0) {
        lookIn = 0.25;
        lookAround();
      }
      lookAtMe();
      if (Math.hypot(me.x - last.x, me.y - last.y) > BUBBLE / 2) restart();
      last = { x: me.x, y: me.y };
      traffic.update(dt, sight());
      for (const v of traffic.honks) sound(v);
      impatience(dt);
      meetAll();
      drawAll(scene.cameras.main.worldView);
    },
    time(before): void {
      const { day, minuteOfDay } = world.state;
      if ((day - before.day) * 1440 + minuteOfDay - before.minuteOfDay > 20) restart();
    },
    light(): void {
      const { day, minuteOfDay } = world.state;
      lamps = lightAt(day, minuteOfDay, skyAt(day, minuteOfDay)).lamps;
    },
    destroy(): void {
      rigs = [];
      living = [];
      unpainted = Object.keys(vehicles);
    },
  };
}
