import Phaser from 'phaser';
import { endOf } from '../art/voxel.ts';
import { bake } from '../textures.ts';
import { rupees } from '../format.ts';
import { inCar, silent } from '../life/garage.ts';
import { nearlyEmpty } from '../life/garage/roadside.ts';
import { gain } from '../life/skills.ts';
import { track } from '../life/stats.ts';
import { showOff } from '../life/stunts.ts';
import { airborne, DRIFT_SECONDS, driftPoints, PX_PER_XP, speedOf, TOP_SPEED, type Bump } from '../riding.ts';
import { holeLine } from '../roadTalk.ts';
import { fuelPrice } from '../simulation.ts';
import { surfaceAt } from '../surface.ts';
import { wetness } from '../weather.ts';
import { DEPTH_AIR, DEPTH_GLOW } from './depth.ts';
import type { System, World } from './world.ts';

type Emitter = Phaser.GameObjects.Particles.ParticleEmitter;
type Effect = 'smoke' | 'dust' | 'spray' | 'sparks';

const PX_PER_METRE = 13;
const PUMP = { x: 1064, y: 318 } as const;
const HOLE_LINE_EVERY = 25;
const SKID_SOUND_EVERY = 0.55;

const EFFECTS: Record<Effect, Phaser.Types.GameObjects.Particles.ParticleEmitterConfig> = {
  smoke: { lifespan: { min: 350, max: 700 }, speedX: { min: -8, max: 8 }, speedY: { min: -16, max: -5 }, scale: { start: 1.5, end: 4 }, alpha: { start: 0.6, end: 0 }, tint: 0xa39da6 },
  dust: { lifespan: { min: 300, max: 650 }, speedX: { min: -22, max: 22 }, speedY: { min: -26, max: -4 }, scale: { start: 1.4, end: 3.6 }, alpha: { start: 0.5, end: 0 }, tint: 0xcbb083 },
  spray: { lifespan: { min: 220, max: 420 }, speedX: { min: -38, max: 38 }, speedY: { min: -70, max: -22 }, gravityY: 260, scale: { start: 1.2, end: 0.8 }, alpha: { start: 0.75, end: 0.2 }, tint: 0xcfe3ea },
  sparks: { lifespan: { min: 140, max: 380 }, speed: { min: 50, max: 190 }, gravityY: 280, scale: { start: 1.2, end: 0.6 }, tint: [0xfff2b0, 0xffc04a, 0xff8a3a], blendMode: 'ADD' },
};

/** What riding leaves in the air behind him, and what he learns from it. */
export function createScooter(world: World): System {
  const { scene } = world;
  let emitters: Record<Effect, Emitter>;
  let wind: Emitter;
  let [ridden, learned] = [0, 0];
  let [slide, spoiled] = [0, false];
  let [holeLineIn, skidIn, scrapeIn, wet] = [0, 0, 0, 0];
  let warned = false;

  const chance = (perSecond: number, dt: number): boolean => Math.random() < perSecond * dt;

  function buildAir(): void {
    bake(scene, 'speck', 1, 1, c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 1, 1); });
    bake(scene, 'streak', 22, 1, c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 22, 1); });
    const emitter = (effect: Effect): Emitter => scene.add.particles(0, 0, 'speck', { ...EFFECTS[effect], emitting: false }).setDepth(effect === 'sparks' ? DEPTH_GLOW : 3.5);
    emitters = { smoke: emitter('smoke'), dust: emitter('dust'), spray: emitter('spray'), sparks: emitter('sparks') };
    wind = scene.add.particles(0, 0, 'streak', { lifespan: 230, rotate: 0, alpha: { start: 0.45, end: 0 }, emitting: false }).setDepth(DEPTH_AIR);
  }

  function puff(effect: Effect, count: number, ahead = -9, x = world.player.x, y = world.player.y): void {
    const [aheadX, aheadY] = endOf(world.motion.heading, ahead);
    emitters[effect].setDepth(effect === 'sparks' ? DEPTH_GLOW : y - 0.5).emitParticleAt(x + aheadX, y + aheadY + 1, count);
  }

  /** Exhaust, dust and water, whatever the wheels and the engine are throwing up. */
  function trail(dt: number): void {
    const { motion, state, player } = world;
    const speed = speedOf(motion);
    if (airborne(motion)) return;
    const surface = surfaceAt(player.x, player.y);
    const pulling = motion.throttle && speed < 115;
    if (!silent(state) && chance((pulling ? 26 : 3) + state.wear / 12, dt)) puff('smoke', 1, inCar(state) ? -24 : -12);
    if (speed < 60) return;
    const loose = surface === 'track' || surface === 'grass';
    if (wet > 0.15 && !loose) {
      if (chance(speed * wet / 5, dt)) puff('spray', 1 + Math.round(speed / 115));
    } else if (chance(loose ? speed / 5 : motion.sliding > 0 ? 34 : 0, dt)) puff(loose ? 'dust' : 'smoke', 1);
  }

  /** Streaks of air past his ears near top speed. */
  function rush(dt: number): void {
    const { motion, player } = world;
    const speed = speedOf(motion);
    if (speed < TOP_SPEED * 0.88 || !chance((speed / TOP_SPEED - 0.8) * 150, dt)) return;
    const [cos, sin] = [motion.vx / speed, motion.vy / speed];
    const side = (Math.random() < 0.5 ? -1 : 1) * (22 + Math.random() * 75);
    const ahead = Math.random() * 170 - 40;
    wind.particleRotate = Math.atan2(sin, cos) * 180 / Math.PI;
    wind.emitParticleAt(player.x + cos * ahead - sin * side, player.y + sin * ahead + cos * side);
  }

  /** Practice makes distance, and distance makes practice. */
  function countDistance(px: number): void {
    ridden += px;
    learned += px;
    if (learned < PX_PER_XP) return;
    learned -= PX_PER_XP;
    const metres = Math.floor(ridden / PX_PER_METRE);
    ridden -= metres * PX_PER_METRE;
    world.apply(state => gain(track(state, 'metresRidden', metres), 'riding', 1));
  }

  function watchSlide(dt: number): void {
    const { motion } = world;
    skidIn -= dt;
    if (motion.sliding > 0) {
      const strength = Math.min(1, Math.abs(motion.slip) / 130);
      slide = motion.sliding;
      if (skidIn <= 0) squeal(strength);
    } else if (slide > 0) endSlide();
    else if (motion.brake && speedOf(motion) > 140 && skidIn <= 0) squeal(0.4);
  }

  function squeal(strength: number): void {
    skidIn = SKID_SOUND_EVERY;
    scene.events.emit('ride:skid', strength);
    world.audio.cue('skid', { volume: 0.03 + 0.07 * strength, rate: 0.9 + Math.random() * 0.25 });
  }

  function endSlide(): void {
    const [seconds, clean] = [slide, !spoiled];
    slide = 0;
    spoiled = false;
    if (!clean || seconds < DRIFT_SECONDS) return;
    world.apply(state => showOff(track(state, 'drifts'), driftPoints(seconds), 1));
    world.float(`Drift ${seconds.toFixed(1)} s`, seconds > 1 ? 'gold' : 'good');
  }

  function onJolt(strength: number, bump: Bump): void {
    puff(wet > 0.15 ? 'spray' : 'dust', 3 + Math.round(6 * strength), 4);
    if (bump === 'breaker' && strength > 0.75) world.float(inCar(world.state) ? 'All four!' : 'Both wheels!', 'gold');
    if (bump !== 'pothole') return;
    world.apply(state => track(state, 'potholes'));
    if (strength > 0.4) puff('sparks', 3, 0);
    if (holeLineIn > 0) return;
    holeLineIn = HOLE_LINE_EVERY;
    world.speak(holeLine(Math.random()), 2400);
  }

  function onCrash(strength: number, nx: number, ny: number): void {
    spoiled = slide > 0;
    const { x, y } = world.player;
    puff('sparks', 5 + Math.round(16 * strength), 0, x - nx * 11, y - ny * 7 - 5);
  }

  /** Metal along metal, or along a wall. A slow lean makes no sparks. */
  function onScrape(strength: number, nx: number, ny: number): void {
    if (strength < 0.3) return;
    const { x, y } = world.player;
    puff('sparks', 1 + Math.round(3 * strength), 0, x - nx * 11, y - ny * 7 - 4);
    if (scrapeIn > 0) return;
    scrapeIn = 0.3;
    world.audio.cue('clank', { volume: 0.02 + 0.04 * strength, rate: 1.6 + Math.random() * 0.4 });
  }

  /** Running dry in the middle of an order is only funny when somebody has warned him. */
  function watchNeedle(): void {
    const { state } = world;
    const low = nearlyEmpty(state);
    if (low === warned) return;
    if (low && !state.riding) return;
    warned = low;
    const electric = silent(state);
    world.track('fuel', low ? {
      title: electric ? 'The battery is nearly flat' : 'Nearly out of petrol', icon: 'petrol', tone: 'bad', order: 4,
      detail: electric ? 'Any socket will do, or the wall at the pump' : `The pump is on the main road. ${rupees(fuelPrice('Regular'))} a litre`, target: PUMP,
    } : null);
    if (low) world.speak(electric ? 'One bar left. The scooter has started to whisper.' : 'The needle is lying down. It does that when it is empty, or tired.', 3400);
  }

  return {
    create(): void {
      buildAir();
      warned = false;
      scene.events.on('ride:scrape', onScrape);
      scene.events.on('ride:jolt', onJolt);
      scene.events.on('ride:crash', onCrash);
    },
    update(dt): void {
      holeLineIn -= dt;
      scrapeIn -= dt;
      if (!world.state.riding || !world.free) return;
      watchSlide(dt);
      trail(dt);
      rush(dt);
      countDistance(speedOf(world.motion) * dt);
    },
    time(): void {
      wet = wetness(world.state.day, world.state.minuteOfDay);
      watchNeedle();
    },
    destroy(): void {
      scene.events.off('ride:jolt', onJolt);
      scene.events.off('ride:crash', onCrash);
      scene.events.off('ride:scrape', onScrape);
    },
  };
}
