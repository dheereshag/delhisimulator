import type Phaser from 'phaser';
import { little, littleKey } from '../../art/dating/little.ts';
import { clothesFor, type Occasion } from '../../art/dating/wardrobe.ts';
import { place } from '../../art/country/plan.ts';
import { stageAt } from '../../places.ts';
import { atNewHome, planAt, planName, planSpot, waitingFor } from '../../life/dating/diary.ts';
import { athome, isFriend } from '../../life/dating/home.ts';
import { womanOf } from '../../life/dating/people.ts';
import { bondOf, datingOf, livesWith, now, stageOf, type WomanId } from '../../life/dating/state.ts';
import { mayChat, STREET_WOMEN, whereIs, type StreetWoman } from '../../life/dating/street.ts';
import { SIZES, weddingToday } from '../../life/dating/wedding.ts';
import { spotOf, type SpotId } from '../../life/stories/spots.ts';
import { registerSprite } from '../../textures.ts';
import { directionOf, personFrame } from '../../walkers.ts';
import { castOf } from '../social/cast.ts';
import type { Point, Spot, World } from '../world.ts';
import { chatWith, goOut, meetHer, startCeremony } from './evenings.ts';

/** Beside the cloth stalls at the village fair. */
const AT_THE_FAIR: Point = place({ x: 1962, y: 872 });
/** Somebody waiting stands a little beside the place, because others use it too. */
const BESIDE = 18;
/** On Food Street that place is behind a string of lights, at his gate the scooter has it, and in the park an aunty. */
const ASIDE: Partial<Record<SpotId, Point>> = { stalls: { x: -14, y: 13 }, lane: { x: 38, y: 5 }, park: { x: -22, y: 0 } };
/** Far enough from a door that he can still go in and wash first. */
const AT_HIS_DOOR: Point = { x: -32, y: 4 };
const NOTICES = 90;

/** One of them on the street: at her usual corner, or waiting for him. */
class Woman {
  readonly image: Phaser.GameObjects.Image;
  private readonly spot: Spot;
  private readonly giveBack?: () => void;

  /** Whoever is `expected` comes before everybody else, and he may ride right up to her. */
  constructor(private readonly world: World, readonly id: WomanId, at: Point, occasion: Occasion, prompt: () => string | null, use: () => void, expected = false) {
    const clothes = clothesFor(id, occasion, world.state.day);
    const key = littleKey(id, clothes);
    registerSprite(world.scene, key, little(id, clothes));
    this.image = world.scene.add.image(at.x, at.y, key, 0).setOrigin(0.5, 1).setDepth(at.y).setName(`dating-${id}`);
    world.shadow(this.image, true);
    if (isFriend(id)) this.giveBack = castOf(world)?.lend(id);
    this.spot = world.addSpot({ id: 'dating:' + id, prompt, radius: 30, at: this.image, speaker: womanOf(id).name, first: expected, riding: expected, use });
  }

  /** Turns to him when he comes near. */
  look(): void {
    const { player } = this.world;
    const [dx, dy] = [player.x - this.image.x, player.y - this.image.y];
    this.image.setFrame(personFrame(Math.hypot(dx, dy) < NOTICES ? directionOf(dx, dy) : 'down', 0));
  }

  /** Goes home while he may be looking. */
  leave(): void {
    this.giveBack?.();
    this.world.removeSpot(this.spot);
    this.world.scene.tweens.add({ targets: this.image, alpha: 0, duration: 400, onComplete: () => this.image.destroy() });
  }

  destroy(): void {
    this.world.removeSpot(this.spot);
    this.image.destroy();
  }
}

interface Post { at: Point; key: string; make: () => Woman }

/** Everybody who can be found somewhere at the moment. */
export class Women {
  private readonly shown = new Map<WomanId, { key: string; woman: Woman }>();
  private seen: readonly unknown[] = [];

  constructor(private readonly world: World) {}

  private post(id: WomanId): Post | null {
    const { world } = this;
    const { state } = world;
    const plan = waitingFor(state);
    const { wedding } = datingOf(state);
    if (wedding?.who === id && weddingToday(state) && state.minuteOfDay >= SIZES[wedding.size].hour * 60 - 60) {
      const { x, y } = spotOf(SIZES[wedding.size].at);
      return { at: { x: x + BESIDE, y }, key: 'wedding', make: () => new Woman(world, id, { x: x + BESIDE, y }, 'bride', () => datingOf(world.state).wedding?.part ? 'Go back to your wedding' : 'Get married', () => startCeremony(world), true) };
    }
    if (plan?.who === id) {
      const { x, y } = planSpot(state, plan);
      const aside = atNewHome(state, plan) ? AT_HIS_DOOR : ASIDE[planAt(plan)] ?? { x: BESIDE, y: 0 };
      const at = { x: x + aside.x, y: y + aside.y };
      // He may have written to her since she came, so the plan is read again when he is there.
      return { at, key: 'plan', make: () => new Woman(world, id, at, 'out', () => `${womanOf(id).name} · ${planName(plan.kind)}`, () => goOut(world, datingOf(world.state).plan ?? plan), true) };
    }
    return (STREET_WOMEN as readonly WomanId[]).includes(id) ? this.usual(id as StreetWoman) : null;
  }

  private usual(id: StreetWoman): Post | null {
    const { world } = this;
    const { state } = world;
    const at = livesWith(state) === id && athome(state, id) ? null : whereIs(state, id);
    const { plan } = datingOf(state);
    // Nobody stands about at work an hour before she is meeting him.
    if (!at || plan?.who === id && plan.day === state.day && Math.abs(now(state) - (plan.day - 1) * 1440 - plan.minute) < 90) return null;
    const { x, y } = at === 'fair' ? AT_THE_FAIR : spotOf(at);
    const point = { x: x + BESIDE, y: y + 6 };
    const prompt = (): string | null => {
      if (stageOf(world.state, id) === 'stranger') return womanOf(id).meet.prompt;
      return mayChat(world.state, id) ? `Talk to ${womanOf(id).name} · 8 min` : null;
    };
    return { at: point, key: String(at), make: () => new Woman(world, id, point, 'work', prompt, () => this.talk(id)) };
  }

  private talk(id: StreetWoman): void {
    if (bondOf(this.world.state, id).stage === 'stranger') meetHer(this.world, id);
    else chatWith(this.world, id);
  }

  update(): void {
    const { state } = this.world;
    const facts = [Math.floor(state.minuteOfDay), state.day, state.life.dating];
    if (facts.some((fact, i) => fact !== this.seen[i])) this.sync();
    this.seen = facts;
    if (state.zone === 'street' || stageAt(this.world.player.x, this.world.player.y)) for (const { woman } of this.shown.values()) woman.look();
  }

  private sync(): void {
    for (const id of ['anjali', 'samira', 'ishita', 'noor', 'priya', 'kavya'] as const) {
      const post = this.post(id);
      const old = this.shown.get(id);
      const key = post && `${post.key}@${this.world.state.day}`;
      if (old?.key === key || !old && !post) continue;
      old?.woman.leave();
      if (post) this.shown.set(id, { key: key!, woman: post.make() });
      else this.shown.delete(id);
    }
  }

  destroy(): void {
    for (const { woman } of this.shown.values()) woman.destroy();
    this.shown.clear();
  }
}
