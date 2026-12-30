import { SOLID } from '../../art/country/furnishings.ts';
import { INSIDE, INTERIOR, interior, LAMPS, ROOM, type Keepsake } from '../../art/country/interior.ts';
import { HOUSE, place } from '../../art/country/plan.ts';
import { Pix } from '../../art/pix.ts';
import { applyEffects } from '../../life/effects.ts';
import { did, didToday, farmOf, knownOf } from '../../life/farm.ts';
import { has } from '../../life/farm/house.ts';
import { roadPast } from '../../life/farm/road.ts';
import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';
import { advanceMinutes, applySleep, isBedtime } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';

const [LEFT, TOP] = STAGES.farmhouse.rect;
const [DAY, LIT] = ['country-inside', 'country-inside-lit'];
const FADE = 200;
const at = ({ x, y }: Point): Point => ({ x: LEFT + x, y: TOP + y });

const KEPT: Record<Keepsake, (state: SimState) => boolean> = {
  kitchen: state => has(state, 'veranda'), stairs: state => has(state, 'upstairs'), garland: state => farmOf(state).house.parties > 0, plumb: state => farmOf(state).plot.owned,
  cutting: state => roadPast(state, 'tape'), register: state => roadPast(state, 'open'), onions: state => knownOf(state, 'kamla').chapter >= 3, wedding: state => farmOf(state).house.wedding === 4, calf: state => farmOf(state).beasts.calf !== '',
};
/** What he thinks of when he looks at each of them. */
const MEMORIES: Partial<Record<Keepsake, string>> = {
  plumb: 'A plumb line that has built two houses. It still knows which way is down.', cutting: '“Minister finds road.” I dust it every time, although it is behind glass.', register: 'The register of holes, volume one. There is no volume two.',
  onions: 'Six onions on a string. I could never cook them. They live here.', wedding: 'Salma is laughing at something outside the picture. It was a truck.', calf: 'Her first photograph. She ate the second one.', garland: 'Marigolds from the first party. They have dried exactly as they hung.',
};

const keepsakes = (state: SimState): Keepsake[] => (Object.keys(KEPT) as Keepsake[]).filter(id => KEPT[id](state));

/** Inside his own four walls: a bed, a stove, a staircase, and whatever has happened so far. */
export class Inside {
  private readonly day: Phaser.GameObjects.Image;
  private readonly lit: Phaser.GameObjects.Image;
  private readonly lamps: Phaser.GameObjects.Image[];
  private drawn = '';
  private memory = 0;
  private moving = false;

  constructor(private readonly world: World) {
    const picture = (key: string, depth: number): Phaser.GameObjects.Image => {
      if (!world.scene.textures.exists(key)) world.scene.textures.createCanvas(key, INTERIOR.w, INTERIOR.h);
      return world.scene.add.image(LEFT, TOP, key).setOrigin(0).setDepth(depth);
    };
    [this.day, this.lit] = [picture(DAY, 0.5), picture(LIT, DEPTH_GLOW)];
    this.lamps = LAMPS.map(lamp => world.glow(LEFT + lamp.x, TOP + lamp.y, lamp.scale, { tint: lamp.tint, always: true }));
    this.build();
    this.furnish();
    this.refresh();
  }

  private build(): void {
    const { left, right, floor, bottom, top } = ROOM;
    const walls: Rect[] = [[left - 10, top, right - left + 20, floor - top], [left - 10, top, 10, bottom - top], [right, top, 10, bottom - top], [left - 10, bottom, right - left + 20, 10], [184, floor, 60, 38], [410, floor, 74, 6], ...SOLID];
    for (const [x, y, w, h] of walls) this.world.addWall([LEFT + x, TOP + y, w, h]);
  }

  private furnish(): void {
    const { world } = this;
    const spot = (id: keyof typeof INSIDE, radius: number, prompt: () => string | null, use: () => void): void => void world.addSpot({ id: 'farmhouse-' + id, at: at(INSIDE[id]), radius, prompt, use });
    spot('door', 24, () => 'Go out', () => this.leave());
    spot('bed', 26, () => isBedtime(world.state.minuteOfDay) ? 'Go to bed · until 7 AM' : 'Lie down for an hour', () => this.sleep());
    spot('stove', 26, () => has(world.state, 'veranda') ? 'The stove' : null, () => this.cook());
    spot('stairs', 24, () => has(world.state, 'upstairs') ? 'Up to the roof' : null, () => this.lookOut());
    spot('wall', 26, () => this.remembered().length ? 'Look at the wall' : null, () => this.remember());
  }

  private remembered(): Keepsake[] { return keepsakes(this.world.state).filter(id => MEMORIES[id]); }
  private remember(): void {
    const all = this.remembered();
    this.world.speak(MEMORIES[all[this.memory++ % all.length]]!, 4400);
  }

  // --- In and out ---

  private through(to: Point, then?: () => void): void {
    if (this.moving) return;
    const { scene } = this.world;
    this.moving = true;
    scene.cameras.main.fadeOut(FADE, 12, 10, 8);
    this.world.audio.cue('tick', { volume: 0.1, rate: 0.5 });
    scene.time.delayedCall(FADE + 20, () => {
      this.world.teleport(to.x, to.y);
      then?.();
      scene.cameras.main.fadeIn(FADE * 1.4, 12, 10, 8);
      this.moving = false;
    });
  }
  enter(): void { this.through(at({ x: ROOM.door, y: ROOM.bottom - 18 })); }
  private leave(): void { this.through(place({ x: HOUSE.x - 20, y: HOUSE.y + 14 })); }

  // --- What one does in a house ---

  private sleep(): void {
    const { world } = this;
    const night = isBedtime(world.state.minuteOfDay);
    world.pass(state => {
      // No telephone rings out here.
      const up: SimState = { ...applySleep(state), phase: 'exploring', alarmRinging: false };
      return night ? applyEffects(up, { fun: 8, energy: 6, mood: 'happy' }) : up;
    }, () => {
      const { x, y } = at(INSIDE.bed);
      world.teleport(x + 8, y + 8);
      if (night) world.speak('Woken by a hen, a tractor and the sun, in that order. It is the kindest alarm I have had.', 4600);
    });
  }

  private cook(): void {
    const { world } = this;
    const tea = didToday(world.state, 'veranda') ? 1 : 6;
    world.menu({ title: 'One flame, two pots, no hurry', options: [
      { id: 'tea', label: `Tea on the veranda · 15 min · +${tea} fun` }, { id: 'dal_rice', label: 'Lentils and rice · 1 grocery · 35 min · +14 HP', disabled: world.state.groceries < 1 },
    ] }, id => {
      if (id === 'tea') return world.pass(state => did(applyEffects(advanceMinutes(state, 15), { fun: tea, energy: 4 }), 'veranda'), () => world.speak('Nothing happened for fifteen minutes. I watched all of it.', 3800));
      world.pass(state => applyEffects(advanceMinutes(state, 35), { groceries: -1, hp: 14, energy: 6, fun: 2 }), () => world.speak('Slightly burnt, on my own stove. The best kind of burnt.', 3400));
    });
  }

  private lookOut(): void {
    const { world } = this;
    const { minuteOfDay } = world.state;
    const fun = didToday(world.state, 'lookout') ? 1 : 5;
    world.apply(state => did(applyEffects(state, { fun }), 'lookout'));
    world.speak(minuteOfDay > 1170 || minuteOfDay < 330 ? 'So many stars that it looks like a mistake.' : 'The river, both villages, the train, and very far off a brown smudge with my office in it.', 5000);
  }

  // --- How it looks ---

  light(power: number): void {
    this.lit.setAlpha(power);
    for (const lamp of this.lamps) lamp.setAlpha(power * 0.38);
  }

  refresh(): void {
    const { state } = this.world;
    const { look } = farmOf(state).house;
    const kept = keepsakes(state);
    const now = JSON.stringify([look, kept]);
    if (now === this.drawn || !has(state, 'room')) return;
    this.drawn = now;
    const [day, lit] = [new Pix(INTERIOR.w, INTERIOR.h), new Pix(INTERIOR.w, INTERIOR.h)];
    interior(day, lit, look, new Set(kept));
    for (const [{ texture }, { data, w, h }] of [[this.day, day], [this.lit, lit]] as const) {
      (texture as Phaser.Textures.CanvasTexture).getContext().putImageData(new ImageData(data, w, h), 0, 0);
      (texture as Phaser.Textures.CanvasTexture).refresh();
    }
  }
}
