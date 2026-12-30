import type { Hours } from '../../city/cast.ts';
import { folk, type FolkId } from '../../art/landmarks/folk.ts';
import type { Pose } from '../../city/acts.ts';
import { seasonOf } from '../../calendar.ts';
import type { TripId } from '../../life/outings/places.ts';
import { LIFE_ATLAS, type Figure } from '../crowd/figure.ts';
import { between, pick } from '../crowd/street.ts';
import type { Point } from '../world.ts';
import { STAGE_ACTS } from './acts.ts';
import { GROUPS, type Group } from './cast.ts';
import { giveBack, show, type Living, type Surroundings } from './life.ts';

const EARSHOT = 110;
const SHY = 15;

const inHours = (hours: readonly Hours[], hour: number): boolean => hours.some(([from, to]) => (hour >= from && hour < to) || hour + 24 < to);

export function isOut({ hours, on, seasons, roof }: Group, day: number, hour: number, rain: number): boolean {
  if (on && (on === 'sunday') !== (day % 7 === 0)) return false;
  if (seasons && !seasons.includes(seasonOf(day).id)) return false;
  return inHours(hours, hour) && (!!roof || rain < 0.12);
}

const isFolk = (who: string): who is FolkId => who in folk;

/** Whether somebody of this name is at their place now. */
export const present = (place: TripId, id: string, day: number, hour: number, rain: number): boolean =>
  GROUPS[place].some(group => group.id === id && isOut(group, day, hour, rain));

/** Everybody who has a fixed place here, and what they are overheard saying. */
export class Troupe implements Living {
  private readonly out = new Map<Group, Figure[]>();
  private callIn = 3;
  /** Nobody performs for these any more: somebody is telling a story with them. */
  readonly hidden = new Set<string>();

  /** `atlas` has everybody who is not in the usual cupboard. */
  constructor(private readonly air: Surroundings, private readonly groups: readonly Group[], private readonly atlas: string) {}

  update(dt: number): void {
    const { street } = this.air;
    const { day } = street.world.state;
    for (const group of this.groups) {
      const wanted = !this.hidden.has(group.id) && isOut(group, day, street.hour, street.sky.rain);
      if (wanted) this.perform(group);
      else this.dismiss(group);
    }
    if ((this.callIn -= dt) > 0) return;
    this.callIn = between(3.5, 8);
    this.call();
  }

  private perform(group: Group): void {
    const { street, origin } = this.air;
    if (!this.out.has(group)) this.out.set(group, street.wardrobe.take(group.cast.length));
    for (const [i, [who, x, y, act]] of group.cast.entries()) {
      const { frame, dx = 0, dy = 0, lift = 0, carry }: Pose = STAGE_ACTS[act](street.now, i);
      const at = this.aside({ x: x + dx, y: y + dy }, act);
      // What they do with their hands comes from the other atlas.
      show(this.air, this.out.get(group)![i], isFolk(who) ? LIFE_ATLAS : this.atlas, { frame: `${who}:${frame}`, ...at, lift, carry, shade: lift > 4 ? 0 : 17, depth: origin.y + at.y + (act === 'write' ? -2 : 0) });
    }
  }

  /** People on the move step round him. */
  private aside(at: Point, act: string): Point {
    if (!['run', 'carry', 'chase', 'patrol', 'dance'].includes(act)) return at;
    const { street: { world: { player } }, origin } = this.air;
    const [dx, dy] = [at.x - (player.x - origin.x), at.y - (player.y - origin.y)];
    const far = Math.hypot(dx, dy);
    return far >= SHY ? at : { x: at.x, y: at.y + (dy < 0 ? -1 : 1) * (SHY - far) };
  }

  private dismiss(group: Group): void {
    const figures = this.out.get(group);
    if (!figures) return;
    giveBack(this.air, figures);
    this.out.delete(group);
  }

  private call(): void {
    const { street } = this.air;
    const near = [...this.out].filter(([{ calls }, [first]]) => calls && street.toPlayer(first.body) < EARSHOT);
    if (!near.length) return;
    const [{ calls }, figures] = pick(near);
    this.air.chat(pick(calls!), pick(figures).body);
  }

  leave(): void {
    for (const group of [...this.out.keys()]) this.dismiss(group);
  }
}
