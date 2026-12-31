import type { Bed } from '../../audio.ts';
import { againToday, canPay, CONTENT, isOpen, type Land } from '../../life/abroad.ts';
import type { Deed } from '../../life/abroad/content.ts';
import { skyThere } from '../../life/abroad/sky.ts';
import { isBedtime } from '../../simulation.ts';
import type { Street } from '../crowd/street.ts';
import { Picture } from '../trips/picture.ts';
import type { World } from '../world.ts';
import { Crossing } from './crossing.ts';
import { Falling } from './falling.ts';
import { Guest } from './guest.ts';
import { furnishLocals } from './locals.ts';
import { Moving } from './moving.ts';
import { planFor } from './setting.ts';
import { Still } from './still.ts';
import { Walkers } from './walkers.ts';
import { Wet } from './wet.ts';

const TOP_DOOR = { x: 762, y: 196 };
const VALLEY_DOOR = { x: 646, y: 190 };

/** What each place sounds like: how loud, by day and at night. */
const SOUNDS: Readonly<Record<Land, readonly (readonly [bed: Bed, day: number, night: number])[]>> = {
  tokyo: [['crowd', 0.07, 0.04], ['traffic', 0.05, 0.03]], kyoto: [['birds', 0.09, 0], ['wind', 0.03, 0.03], ['night', 0, 0.06]],
  alps: [['birds', 0.06, 0], ['wind', 0.06, 0.07]], singapore: [['crowd', 0.05, 0.03], ['birds', 0.05, 0], ['night', 0, 0.09]],
  dubai: [['bazaar', 0.06, 0.03], ['wind', 0.03, 0.05], ['night', 0, 0.03]], london: [['traffic', 0.05, 0.03], ['crowd', 0.04, 0.02], ['birds', 0.03, 0]],
};
const RAIN = 0.16;

/** One country while he is standing in it. */
export class Place {
  readonly picture: Picture;
  readonly guest: Guest;
  private readonly still: Still;

  constructor(private readonly world: World, street: Street, readonly land: Land, light: number) {
    const plan = planFor(land, world.state.day);
    const wide = plan.setting.rect[2];
    this.picture = new Picture(world, street, plan, light);
    const { air } = this.picture;
    this.picture.join(new Moving(air, land), new Walkers(air, land, wide, this.picture.solid), new Falling(air, land), new Wet(air, land, wide));
    if (land === 'tokyo') this.picture.join(new Crossing(air));
    this.guest = new Guest(world, this.picture, land);
    this.still = new Still(world, this.picture, land);
    this.furnish();
    furnishLocals(this.guest);
  }

  private furnish(): void {
    const { guest, picture, land } = this;
    const { counters, deeds, shop, card, bed } = CONTENT[land];
    const spot = (id: string, [x, y]: readonly [number, number], prompt: string | (() => string | null), use: () => void, radius = 22): void =>
      picture.spot({ id: 'abroad-' + id, at: { x, y }, radius, prompt, use });
    for (const counter of counters) spot(counter.id, counter.at, () => guest.open(counter) ? counter.prompt : null, () => guest.order(counter));
    for (const deed of deeds) spot(deed.id, deed.at, () => guest.promptOf(deed), () => guest.begin(this.priced(deed)), deed.radius);
    spot('shop', shop.at, () => isOpen([9, 23], guest.state) ? shop.prompt : null, () => guest.shop(), 18);
    spot('card', card.at, 'A postcard for Mum', () => guest.postcard(), 16);
    spot('bed', bed.at, bed.prompt, () => guest.bed());
    if (land !== 'alps') return;
    guest.after = ({ id }) => { if (id === 'up') this.carry(TOP_DOOR); };
    spot('down', [TOP_DOOR.x, TOP_DOOR.y - 14], 'Cable car down to the lake', () => this.carry(VALLEY_DOOR));
  }

  /** A return ticket for the mountain is good for the whole day, and at night nobody without one is left below: the beds are up there. */
  private priced(deed: Deed): Deed {
    const { guest: { state, country }, land } = this;
    if (deed.id !== 'up') return deed;
    const stranded = isBedtime(state.minuteOfDay) && !canPay(state, country, deed.price ?? 0);
    return stranded || againToday(state, land, 'up') ? { ...deed, price: 0 } : deed;
  }

  private carry({ x, y }: { x: number; y: number }): void {
    const at = this.picture.onMap({ x, y });
    this.world.audio.cue('clank', { volume: 0.08 });
    this.world.teleport(at.x, at.y);
  }

  update(dt: number): void {
    this.picture.update(dt);
    this.still.update(dt);
  }

  sounds(): void {
    const { state: { day, minuteOfDay, phase }, audio } = this.world;
    const dark = this.picture.view.darkness;
    const asleep = phase === 'sleeping' ? 0.4 : 1;
    for (const [bed, bright, late] of SOUNDS[this.land]) audio.bed(bed, (bright + (late - bright) * dark) * asleep);
    audio.bed('rain', skyThere(this.land, day, minuteOfDay).rain * RAIN * asleep);
  }

  destroy(): void {
    for (const [bed] of SOUNDS[this.land]) this.world.audio.bed(bed, 0);
    this.world.audio.bed('rain', 0);
    this.guest.destroy();
    this.picture.destroy();
  }
}
