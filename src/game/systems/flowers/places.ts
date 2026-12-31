import type Phaser from 'phaser';
import { DOORS, WALL, place } from '../../art/gali/plan.ts';
import { playing, SCENES } from '../../city/cast.ts';
import { buyBunch, choices, FLOWERS, flowersOf, gaveToday, NURSERY_INR, worthGiving } from '../../life/flowers.ts';
import { offer, type Gift } from '../../life/flowers/giving.ts';
import { affords } from '../../life/effects.ts';
import { PLACES } from '../../places.ts';
import { rupees } from '../../format.ts';
import type { MenuOption } from '../../types.ts';
import { skyAt } from '../../weather.ts';
import { onFoot } from '../leisure/kit.ts';
import type { Point, World } from '../world.ts';
import { petals, stemTexture } from './fx.ts';
import type { Offering } from './offer.ts';

/** Benches with old men on them, by the scene that puts them there. */
const BENCHES = { 'avenue-bench': 'an old man on the bench', 'bagh-paper': 'the old man with the paper' } as const;
const NURSERY = { x: 1650, y: 1030 } as const;
const NURSERY_HOURS = [8 * 60, 18.5 * 60] as const;

interface Shrine { id: string; at: Point; lays: Point; prompt: string; words: string }
const DOOR = PLACES.gurudwara.door;
const SHRINES: readonly Shrine[] = [
  { id: 'temple', at: { x: DOOR.x, y: DOOR.y + 6 }, lays: { x: DOOR.x, y: DOOR.y - 2 }, prompt: 'Leave flowers at the temple', words: 'They are lying with all the others now. I cannot tell which ones are mine, and that is the point.' },
  { id: 'lane-shrine', at: place({ x: (DOORS.kanta.x + DOORS.pinky.x) / 2 + 1, y: WALL + 11 }), lays: place({ x: (DOORS.kanta.x + DOORS.pinky.x) / 2 + 1, y: WALL + 2 }), prompt: 'Leave a flower at the shrine', words: 'A small light, a small flower. Somebody will sweep it up at six, and be nice about it.' },
];

/** Where flowers go besides into somebody's hand, and where they can be had for money. */
export class Places {
  constructor(private readonly world: World, private readonly offering: Offering) {
    for (const [id, words] of Object.entries(BENCHES)) this.bench(id, words);
    for (const shrine of SHRINES) this.shrine(shrine);
    world.addSpot({ id: 'flower-nursery', at: NURSERY, radius: 24, speaker: 'The gardener', prompt: () => this.nurseryPrompt(), use: () => this.buy() });
  }

  private get carrying(): boolean {
    return onFoot(this.world.state) && worthGiving(this.world.state).length > 0;
  }

  private bench(id: string, words: string): void {
    const { world } = this;
    const scene = SCENES.find(one => one.id === id);
    if (!scene) return;
    const at = { x: scene.cast[0][1], y: scene.cast[0][2] };
    const there = (): boolean => {
      const { day, minuteOfDay } = world.state;
      return this.carrying && !gaveToday(world.state, id) && playing(scene, day, minuteOfDay / 60, skyAt(day, minuteOfDay).rain);
    };
    world.addSpot({ id: 'flower-' + id, at: { x: at.x, y: at.y + 8 }, radius: 26, prompt: () => there() ? `Give ${words} a flower` : null,
      use: () => this.choose('Two old men, and one of them has already seen it.', gift => this.offering.hand({ circle: 'elder', id }, at, 'The old man', gift)) });
  }

  private shrine({ id, at, lays, prompt, words }: Shrine): void {
    const { world } = this;
    world.addSpot({ id: 'flower-' + id, at, radius: 17, prompt: () => this.carrying && !gaveToday(world.state, id) ? prompt : null,
      use: () => this.choose('Which one?', gift => this.lay(id, gift, lays, words)) });
  }

  private choose(title: string, then: (gift: Gift) => void): void {
    const { state } = this.world;
    if (flowersOf(state).tied) return then('bunch');
    const kinds = choices(state);
    if (kinds.length === 1) return then(kinds[0].kind);
    const options: MenuOption[] = kinds.slice(0, 5).map(({ kind }) => ({ id: kind, label: FLOWERS[kind].name, icon: `flower-${kind}` }));
    this.world.menu({ title, options }, id => then(id as Gift));
  }

  private lay(id: string, gift: Gift, at: Point, words: string): void {
    const { world, world: { scene } } = this;
    const kinds = gift === 'bunch' ? flowersOf(world.state).bunch.map(({ kind }) => kind) : [gift];
    world.apply(state => offer(state, id, gift));
    world.audio.cue('bell', { volume: 0.05 });
    kinds.slice(0, 4).forEach((kind, i) => this.lie(scene, stemTexture(scene, kind), { x: at.x - 6 + i * 5, y: at.y }));
    petals(world, kinds[0], { x: at.x, y: at.y - 12 }, 4);
    world.speak(words, 4600);
  }

  private lie(scene: Phaser.Scene, key: string, { x, y }: Point): void {
    const image = scene.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y + 2);
    scene.tweens.add({ targets: image, alpha: 0, delay: 40_000, duration: 2000, onComplete: () => image.destroy() });
  }

  // --- The nursery on the ring road ---

  private nurseryPrompt(): string | null {
    const { state } = this.world;
    const [from, to] = NURSERY_HOURS;
    return onFoot(state) && !flowersOf(state).bunch.length && state.minuteOfDay >= from && state.minuteOfDay < to ? `A bunch of flowers · ${rupees(NURSERY_INR)}` : null;
  }

  private buy(): void {
    const { world } = this;
    if (!affords(world.state, { cash: -NURSERY_INR })) return world.speak('"Plants only, says the sign. And money only, says the plant."', 3400);
    world.apply(buyBunch);
    world.audio.cue('coin');
    world.float('-' + rupees(NURSERY_INR), 'bad');
    world.speak('"Who is she? Or he? Or is somebody ill? Do not tell me. I put in one more."', 4200);
  }
}
