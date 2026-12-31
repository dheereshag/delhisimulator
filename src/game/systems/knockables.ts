import type Phaser from 'phaser';
import { roadside } from '../art/roadside.ts';
import type { Cue } from '../audio.ts';
import { endOf } from '../art/voxel.ts';
import { touches } from '../drivers.ts';
import { LITTER, NATURE, sideOf, ROWS, struck, type Litter, type LitterKind, type Side } from '../knockables.ts';
import { inCar } from '../life/garage.ts';
import { patchLife } from '../life/index.ts';
import { track } from '../life/stats.ts';
import { showOff } from '../life/stunts.ts';
import { airborne, speedOf } from '../riding.ts';
import { smashLine } from '../roadTalk.ts';
import { weave, type Weave } from '../slalom.ts';
import { registerSprite } from '../textures.ts';
import type { Point, System, World } from './world.ts';

type Image = Phaser.GameObjects.Image;

/** Lies on the ground as a shadow with a body. The picture hangs above it. */
interface Prop extends Litter {
  ground: Phaser.Physics.Arcade.Image;
  picture: Image;
  height: number;
  climb: number;
  /** Pixels tumbled or rolled, which picks the frame. */
  turned: number;
  moving: boolean;
  /** Still where the morning found it. */
  tidy: boolean;
  gone: boolean;
}

const NEAR = 420;
const GRAVITY = 560;
const QUARTER_TURN = 9;
/** Rows are put back when nobody has been near them for this long. */
const TIDY_AFTER = 45;
/** Everything that falls within this long counts as one strike. */
const STRIKE_WINDOW = 1.6;
const STRIKE = 4;

const SOUNDS: Record<LitterKind, { cue: Cue; rate: number }> = {
  cone: { cue: 'cone', rate: 1 }, bucket: { cue: 'clank', rate: 1.35 }, box: { cue: 'cone', rate: 0.7 }, matka: { cue: 'crunch', rate: 1.5 },
  stool: { cue: 'clank', rate: 1.8 }, football: { cue: 'bounce', rate: 1 }, tyre: { cue: 'bounce', rate: 0.6 },
};

/** Cones, pots, buckets and footballs that were asking for it. */
export function createKnockables(world: World): System {
  const { scene, player } = world;
  let props: Prop[] = [];
  let shards: Phaser.GameObjects.Particles.ParticleEmitter;
  let runs: (Weave | null)[] = ROWS.map(() => null);
  let away = ROWS.map(() => 0);
  let last: Point = { x: 0, y: 0 };
  let [strike, strikeLeft, quietFor] = [0, 0, 0];

  function place(litter: Litter): Prop {
    const { size } = NATURE[litter.kind];
    const ground = scene.physics.add.image(litter.x, litter.y, 'shadow').setDepth(3).setDisplaySize(size * 2 + 6, size + 2).setAlpha(0.75);
    ground.setBounce(0.6).setBodySize(size * 2 / ground.scaleX, size / ground.scaleY);
    const prop: Prop = { ...litter, ground, picture: scene.add.image(0, 0, 'prop-' + litter.kind), height: 0, climb: 0, turned: 0, moving: false, tidy: true, gone: false };
    reset(prop);
    return prop;
  }

  function reset(prop: Prop): void {
    Object.assign(prop, { height: 0, climb: 0, turned: 0, moving: false, tidy: true, gone: false });
    prop.ground.disableBody().setPosition(prop.x, prop.y).setVisible(true);
    prop.picture.setVisible(true).setFrame(0);
    draw(prop);
  }

  function draw({ kind, ground: { x, y }, picture, height, turned }: Prop): void {
    const frames = picture.texture.frameTotal - 1;
    const turn = Math.floor(turned / QUARTER_TURN);
    // A tyre lies flat until it rolls, and has no flat frame while it does.
    const frame = kind === 'tyre' ? (turned ? 1 + turn % 3 : 0) : turn % frames;
    picture.setFrame(frame).setOrigin(0.5, 1).setPosition(Math.round(x), Math.round(y - height) + 3).setDepth(y + 1);
  }

  // --- Flying ---

  function launch(prop: Prop, hit: { vx: number; vy: number }, aside: Point): void {
    const { vx, vy, climb } = struck(prop.kind, hit, aside, Math.random());
    prop.ground.enableBody(true, prop.ground.x, prop.ground.y, true, true).setVelocity(vx, vy);
    Object.assign(prop, { climb, moving: true, tidy: false });
  }

  function clatter({ kind, ground: { x, y } }: Prop, loud: number): void {
    const near = 1 - Math.hypot(x - player.x, y - player.y) / NEAR;
    const { cue, rate } = SOUNDS[kind];
    if (near > 0 && loud > 0.08) world.audio.cue(cue, { volume: 0.12 * near * Math.min(1, loud), rate: rate * (0.92 + Math.random() * 0.16) });
  }

  function shatter(prop: Prop, { vx, vy }: { vx: number; vy: number }): void {
    const { x, y } = prop.ground;
    Object.assign(prop, { gone: true, tidy: false, moving: false });
    prop.picture.setVisible(false);
    prop.ground.disableBody(true, true);
    shards.setDepth(y + 2).setParticleSpeed(vx * 0.35, vy * 0.35).emitParticleAt(x, y - 4, 14);
  }

  function fly(prop: Prop, dt: number): void {
    const { bounce, drag, rolls } = NATURE[prop.kind];
    const { velocity } = prop.ground.body as Phaser.Physics.Arcade.Body;
    const speed = velocity.length();
    prop.climb -= GRAVITY * dt;
    prop.height += prop.climb * dt;
    if (prop.height <= 0) {
      const landed = -prop.climb;
      prop.height = 0;
      prop.climb = landed > 60 ? landed * bounce : 0;
      if (prop.climb) clatter(prop, landed / 320);
      velocity.scale(Math.max(0, 1 - drag * dt / (speed || 1)));
    }
    if (rolls || prop.climb || prop.height) prop.turned += speed * dt * (rolls ? 0.8 : 1);
    if (speed <= 5 && !prop.climb && !prop.height) settle(prop);
    draw(prop);
  }

  /** A tyre falls flat, and no cone has ever come to rest on its tip. */
  function settle(prop: Prop): void {
    prop.moving = false;
    prop.ground.disableBody();
    if (prop.kind === 'tyre') prop.turned = 0;
    if (prop.kind === 'cone' && Math.floor(prop.turned / QUARTER_TURN) % 4 === 2) prop.turned += QUARTER_TURN;
  }

  /** What flies into something else takes it along. */
  function topple(prop: Prop, near: readonly Prop[]): void {
    if (prop.height > 9) return;
    const { x, y, body } = prop.ground;
    const { x: vx, y: vy } = body!.velocity;
    if (Math.hypot(vx, vy) < 40) return;
    for (const other of near) {
      if (other.moving || other.gone) continue;
      const side = sideOf({ x, y }, { x, y }, other.ground);
      if (side.far > NATURE[prop.kind].size + NATURE[other.kind].size) continue;
      knockOver(other, { vx: vx * 0.7, vy: vy * 0.7 }, side);
      (body as Phaser.Physics.Arcade.Body).velocity.scale(0.6);
    }
  }

  function knockOver(prop: Prop, hit: { vx: number; vy: number }, aside: Point): void {
    clatter(prop, 0.25 + Math.hypot(hit.vx, hit.vy) / 300);
    if (NATURE[prop.kind].breaks) shatter(prop, hit);
    else launch(prop, hit, aside);
  }

  // --- Whoever hits it ---

  /** On foot he only pushes, except a football, which nobody can walk past. */
  function kick(prop: Prop, side: Side): void {
    const { x: vx, y: vy } = player.body!.velocity;
    if (Math.hypot(vx, vy) < 8) return;
    const ball = prop.kind === 'football';
    if (NATURE[prop.kind].breaks) return;
    if (ball) clatter(prop, 0.7);
    launch(prop, { vx: vx * (ball ? 2.6 : 1), vy: vy * (ball ? 2.6 : 1) }, side);
    if (ball) prop.climb = 70 + Math.random() * 60;
  }

  function rideInto(prop: Prop, side: Side): void {
    const { motion, state } = world;
    const speed = speedOf(motion);
    if (speed < 15) return;
    const first = prop.tidy;
    knockOver(prop, motion, side);
    const cost = Math.min(50, speed * NATURE[prop.kind].costs);
    if (state.riding && cost > 0) world.knock(-motion.vx / speed, -motion.vy / speed, cost);
    if (first) count(prop);
  }

  function count(prop: Prop): void {
    strike++;
    strikeLeft = STRIKE_WINDOW;
    if (quietFor > 0 || Math.random() > (prop.kind === 'matka' ? 1 : 0.25)) return;
    quietFor = 14;
    world.speak(smashLine(prop.kind, Math.random()), 2600);
  }

  function endStrike(): void {
    const n = strike;
    strike = 0;
    world.apply(state => {
      const counted = track(state, 'conesHit', n);
      return n < STRIKE ? counted : showOff(counted, n, 3);
    });
    if (n >= STRIKE) world.float(`Strike ×${n}`, 'gold');
  }

  /** Hitting is judged along the whole way he has come since the last frame, wheel to wheel. */
  function meetPlayer(near: readonly Prop[]): void {
    const { state: { riding, pushing }, motion } = world;
    if (!player.visible || airborne(motion)) return;
    const [long, wide] = riding ? inCar(world.state) ? [22, 10] : [10, 5] : pushing ? [9, 5] : [0, 5];
    const [dx, dy] = endOf(motion.heading, long);
    const jumped = Math.hypot(player.x - last.x, player.y - last.y) > 60;
    const from = jumped ? player : last;
    for (const prop of near) {
      if (prop.gone || prop.height > 12) continue;
      const side = sideOf({ x: from.x - dx, y: from.y - dy }, { x: player.x + dx, y: player.y + dy }, prop.ground);
      if (side.far > wide + NATURE[prop.kind].size) continue;
      if (riding) rideInto(prop, side);
      else kick(prop, side);
    }
  }

  function meetTraffic(near: readonly Prop[]): void {
    for (const vehicle of world.traffic.vehicles) {
      if (vehicle.speed < 12) continue;
      const [vx, vy] = [Math.cos(vehicle.heading) * vehicle.speed, Math.sin(vehicle.heading) * vehicle.speed];
      for (const prop of near) {
        const { x, y } = prop.ground;
        if (prop.gone || prop.moving || !touches(vehicle, x, y, 2)) continue;
        knockOver(prop, { vx: vx * 1.4, vy: vy * 1.4 }, sideOf(vehicle, vehicle, { x, y }));
      }
    }
  }

  // --- Slaloms ---

  const standing = (row: number): boolean => props.every(prop => prop.row !== row || prop.tidy);

  function followRows(dt: number): void {
    ROWS.forEach((row, n) => {
      const before = runs[n]?.passed ?? 0;
      const run = world.state.riding && standing(n) ? weave(runs[n], row, last, player, dt) : null;
      runs[n] = run;
      if (run?.passed === row.length) finish(n, run.seconds);
      else if (run && run.passed > before && run.passed > 1) countGate(run.passed, row.length);
    });
  }

  /** From the second cone on it is no accident, so each one rings a little higher. */
  function countGate(passed: number, of: number): void {
    world.audio.cue('bell', { volume: 0.05, rate: 1.2 + 0.15 * passed });
    world.float(`${passed} of ${of}`, 'info');
  }

  function finish(row: number, seconds: number): void {
    runs[row] = null;
    const time = Math.round(seconds * 10) / 10;
    const { slalomBest } = world.state.life.records;
    const best = !slalomBest || time < slalomBest;
    world.apply(state => showOff(best ? patchLife(state, 'records', { slalomBest: time }) : state, 12, 5));
    world.audio.cue(best ? 'cheer' : 'coin');
    world.float(`Slalom ${time.toFixed(1)} s`, 'gold');
    if (best && slalomBest) world.toast('Best slalom yet', { text: `${time.toFixed(1)} s, down from ${slalomBest.toFixed(1)}`, tone: 'gold' });
  }

  /** Somebody always puts the cones back. Nobody has ever seen who. */
  function tidyRows(dt: number): void {
    ROWS.forEach((row, n) => {
      const seen = row.some(({ x, y }) => Math.hypot(x - player.x, y - player.y) < NEAR + 40);
      away[n] = seen ? 0 : away[n] + dt;
      if (away[n] < TIDY_AFTER || standing(n)) return;
      for (const prop of props) if (prop.row === n) reset(prop);
    });
  }

  return {
    create(): void {
      for (const [key, sprite] of Object.entries(roadside)) registerSprite(scene, key, sprite);
      props = LITTER.map(place);
      scene.physics.add.collider(props.map(({ ground }) => ground), world.walls);
      shards = scene.add.particles(0, 0, 'prop-shard', {
        frame: [0, 1], lifespan: { min: 350, max: 800 }, speedX: { min: -70, max: 70 }, speedY: { min: -120, max: -20 }, gravityY: 330,
        rotate: { min: 0, max: 270 }, alpha: { start: 1, end: 0, ease: 'Expo.easeIn' }, emitting: false,
      });
      last = { x: player.x, y: player.y };
    },
    update(dt): void {
      quietFor -= dt;
      if (scene.physics.world.isPaused) return;
      const near = props.filter(({ ground: { x, y } }) => Math.abs(x - player.x) < NEAR && Math.abs(y - player.y) < NEAR);
      for (const prop of near) if (prop.moving) {
        topple(prop, near);
        fly(prop, dt);
      }
      meetTraffic(near);
      if (world.free) {
        followRows(dt);
        meetPlayer(near);
      }
      if (strikeLeft > 0 && (strikeLeft -= dt) <= 0) endStrike();
      tidyRows(dt);
      last = { x: player.x, y: player.y };
    },
    time(before): void {
      if (before.day === world.state.day) return;
      props.forEach(reset);
    },
    destroy(): void {
      props = [];
      runs = ROWS.map(() => null);
      away = ROWS.map(() => 0);
    },
  };
}
