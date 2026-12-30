import type { FolkId } from '../../art/landmarks/folk.ts';
import { stride, type Carry } from '../../city/acts.ts';
import { pickParty, streetLife } from '../../city/schedule.ts';
import type { TripId } from '../../life/outings/places.ts';
import { LIFE_ATLAS, type Figure } from '../crowd/figure.ts';
import { between, pick } from '../crowd/street.ts';
import { giveBack, show, type Air, type Living } from './life.ts';

/** Strips of ground with nothing standing in them, and how full they get compared with his own colony. */
const LANES: Readonly<Record<TripId, { rows: readonly (readonly [number, number])[]; busy: number }>> = {
  chandni: { rows: [[206, 232], [240, 286]], busy: 1.25 },
  indiagate: { rows: [[246, 256], [264, 286]], busy: 0.8 },
  cp: { rows: [[214, 226], [244, 276]], busy: 1 },
  hauzkhas: { rows: [[236, 244], [256, 284]], busy: 0.4 },
  dillihaat: { rows: [[190, 196], [274, 288]], busy: 0.8 },
};
const EDGE = { left: -30, right: 1070 } as const;
const ROOM = 16;
const NEXT = 0.7;

interface Party { who: readonly FolkId[]; figures: Figure[]; x: number; y: number; way: 1 | -1; pace: number; rest: number; look: number; clothes: number }

/** Everybody who only came to walk from one end to the other. */
export class Passers implements Living {
  private readonly parties: Party[] = [];
  private nextIn = 0;
  private settled = false;

  constructor(private readonly air: Air) {}

  update(dt: number): void {
    const { street, place } = this.air;
    const wanted = Math.round(streetLife(street.world.state.day, street.hour, street.sky) * LANES[place].busy);
    this.nextIn -= dt;
    for (let i = 0; i < 30 && this.count < wanted && (!this.settled || this.nextIn <= 0); i++) this.invite(!this.settled);
    this.settled = true;
    for (const party of [...this.parties]) this.walk(party, dt, wanted);
  }

  private get count(): number {
    return this.parties.reduce((sum, { who }) => sum + who.length, 0);
  }

  private invite(anywhere: boolean): void {
    const { street, place } = this.air;
    this.nextIn = NEXT * between(0.6, 1.8);
    const party = pickParty(street.world.state.day, street.hour, Math.random());
    if (!party) return;
    const way = Math.random() < 0.5 ? 1 : -1;
    const [from, to] = pick(LANES[place].rows);
    this.parties.push({
      who: party.who, figures: street.wardrobe.take(party.who.length), way, pace: party.pace * between(0.85, 1.1), rest: 0, look: Math.random() * 9, clothes: Math.floor(Math.random() * 12),
      x: anywhere ? between(20, 1020) : way > 0 ? EDGE.left : EDGE.right, y: between(from, to),
    });
  }

  private walk(party: Party, dt: number, wanted: number): void {
    party.look += dt;
    if (party.rest > 0) party.rest -= dt;
    else this.step(party, dt);
    const gone = party.x < EDGE.left - 30 || party.x > EDGE.right + 30;
    const spare = this.count > wanted + 4 && !this.air.street.inView({ x: this.air.origin.x + party.x, y: this.air.origin.y + party.y }, 60);
    if (gone || spare) return this.dismiss(party);
    for (const [i, who] of party.who.entries()) this.draw(party, i, who);
  }

  /** On, unless something is worth stopping for. */
  private step(party: Party, dt: number): void {
    const { street, origin } = this.air;
    const { player } = street.world;
    party.x += party.way * party.pace * dt;
    if (street.sky.rain < 0.1 && Math.random() < dt * 0.02) party.rest = between(1.5, 5);
    const [dx, dy] = [player.x - origin.x - party.x, player.y - origin.y - party.y];
    if (dx * party.way > 0 && Math.abs(dx) < ROOM * 2 && Math.abs(dy) < ROOM) party.y += (dy > 0 ? -1 : 1) * dt * 26;
  }

  private draw(party: Party, i: number, who: FolkId): void {
    const { street } = this.air;
    const waiting = party.rest > 0;
    const side = party.way > 0 ? 9 : 6;
    const frame = waiting ? [0, 3, 0][i % 3] : stride(party.look + i * 0.13, side, party.pace / 5.5);
    show(this.air, party.figures[i], LIFE_ATLAS, {
      frame: `${who}:${frame}`, x: party.x - party.way * Math.floor(i / 2) * 15 - i % 2 * 5, y: party.y + (i % 2) * 7, carry: this.outfit(party, i, frame, street.sky.rain > 0.1, street.cold),
    });
  }

  private outfit({ clothes }: Party, i: number, frame: number, rain: boolean, cold: boolean): Carry | null {
    if (rain) return i % 2 ? null : { frame: `umbrella:${(clothes + i) % 5}`, dx: 1, dy: -13 };
    const view = frame < 3 ? 0 : frame < 6 ? 1 : 2;
    return cold && (clothes + i) % 3 ? { frame: `scarf:${(clothes + i) % 3 * 3 + view}`, dx: 0, dy: -6 } : null;
  }

  private dismiss(party: Party): void {
    giveBack(this.air, party.figures);
    this.parties.splice(this.parties.indexOf(party), 1);
  }

  leave(): void {
    for (const party of [...this.parties]) this.dismiss(party);
  }
}
