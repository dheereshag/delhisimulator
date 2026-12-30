import { wayOut } from '../../city/ground.ts';
import { NODES, type NodeId } from '../../city/paths.ts';
import { pickParty, streetLife } from '../../city/schedule.ts';
import { ring } from '../../district.ts';
import type { FolkId } from '../../art/landmarks/folk.ts';
import { METRO_STOPPED } from '../landmarks/line.ts';
import { Party } from './stroller.ts';
import { between, pick, type Life, type Street } from './street.ts';
import type { Point } from '../world.ts';

/** They come and go out of sight, but not much further. */
const OUT_OF_VIEW = 34;
const BEYOND = { x: 256, y: 266 } as const;
/** Ground that a usual window covers this way. The crowds in schedule.ts are meant for that much of the city. */
const USUAL = 470 * 400;
const LINGER = [0, 0, 3, 7, 14] as const;
const NEXT = 0.35;
/** Off the train, and how far from the station anybody would see them. */
const PASSENGERS = [3, 7] as const;
const STATION_VIEW = 300;
const IDS: readonly NodeId[] = Object.keys(NODES);
/** Not many people walk the far side of the ring. */
const DESTINATIONS = IDS.filter(id => !/^[io]\d/.test(id));

/** Everybody on the way from one place to another. */
export class Strollers implements Life {
  private readonly street: Street;
  private readonly parties: Party[] = [];
  private nextIn = 0;
  private settled = false;
  private arriving = 0;
  private gateIn = 0;

  constructor(street: Street) {
    this.street = street;
    street.world.scene.events.on(METRO_STOPPED, this.trainStopped, this);
  }

  destroy(): void {
    this.street.world.scene.events.off(METRO_STOPPED, this.trainStopped, this);
  }

  private trainStopped(at: Point): void {
    const { eye, half } = this.street;
    if (Math.abs(at.x - eye.x) < half.x + STATION_VIEW && Math.abs(at.y - eye.y) < half.y + STATION_VIEW) [this.arriving, this.gateIn] = [Math.round(between(...PASSENGERS)), 3];
  }

  /** One at a time, because only one of the gates works. */
  private passengers(dt: number): void {
    if (!this.arriving || (this.gateIn -= dt) > 0) return;
    this.arriving--;
    this.gateIn = between(0.7, 1.6);
    const party = pickParty(this.street.world.state.day, this.street.hour, Math.random());
    if (party) this.send(party.who.slice(0, 2), party.pace * 1.15, 'gate');
  }

  /** How far to either side of him people exist. */
  private get reach(): Point {
    const { half } = this.street;
    return { x: half.x + BEYOND.x, y: half.y + BEYOND.y };
  }

  private get wanted(): number {
    const { street, reach } = this;
    return Math.round(streetLife(street.world.state.day, street.hour, street.sky) * reach.x * reach.y / USUAL);
  }

  private get people(): number {
    return this.parties.reduce((sum, { who }) => sum + who.length, 0);
  }

  update(dt: number): void {
    const { street } = this;
    this.nextIn -= dt;
    this.passengers(dt);
    if (street.moved) this.clear();
    if (street.eye.y < ring.gate - 170) return this.clear();
    const { wanted } = this;
    for (const { who, x, y } of street.leaving.splice(0)) this.walkOff(who, { x, y });
    // The first time, and after any jump, the street fills up before he looks.
    for (let i = 0; i < (this.settled ? 1 : 24) && this.people < wanted && (this.nextIn <= 0 || !this.settled); i++) this.invite(!this.settled);
    this.settled = true;
    for (const party of [...this.parties]) this.guide(party, dt, wanted);
  }

  private guide(party: Party, dt: number, wanted: number): void {
    party.update(dt);
    const { reach, street: { eye } } = this;
    const gone = Math.abs(party.x - eye.x) > reach.x || Math.abs(party.y - eye.y) > reach.y;
    const spare = this.people > wanted + 3 && !this.street.inView(party, OUT_OF_VIEW);
    if (gone || spare) return this.dismiss(party);
    const at = party.arrived;
    if (!at) return;
    party.goOn(this.destination(at));
    party.rest(pick(LINGER) * (this.street.sky.rain > 0.1 ? 0 : 1));
  }

  private invite(anywhere: boolean): void {
    this.nextIn = NEXT;
    const { street, reach } = this;
    const near = IDS.filter(id => {
      const at = NODES[id];
      return Math.abs(at.x - street.eye.x) < reach.x - 60 && Math.abs(at.y - street.eye.y) < reach.y - 60 && (anywhere || !street.inView(at, OUT_OF_VIEW));
    });
    if (!near.length) return;
    const party = pickParty(street.world.state.day, street.hour, Math.random());
    if (party) this.send(party.who, party.pace, pick(near));
  }

  /** Puts people on the street and gives them somewhere to be. */
  private send(who: readonly FolkId[], pace: number, from: NodeId, start?: Point): Party {
    const party = new Party(this.street, who, pace, from, this.destination(from), start);
    this.parties.push(party);
    return party;
  }

  /** One who has finished eating, playing or arguing looks round, gets up and goes. */
  private walkOff(who: FolkId, start: Point): void {
    const corner = wayOut(start);
    if (corner) this.send([who], between(23, 31), corner, start).rest(this.street.sky.rain > 0.1 ? Math.random() : between(0, 4));
  }

  private destination(from: NodeId): NodeId {
    const { eye } = this.street;
    const likely = DESTINATIONS.filter(id => id !== from && Math.hypot(NODES[id].x - eye.x, NODES[id].y - eye.y) < between(260, 700));
    return pick(likely.length ? likely : DESTINATIONS);
  }

  private dismiss(party: Party): void {
    this.street.wardrobe.give(party.figures);
    this.parties.splice(this.parties.indexOf(party), 1);
  }

  /** After a teleport nobody from the old street should be standing around in the new one. */
  private clear(): void {
    for (const party of [...this.parties]) this.dismiss(party);
    this.street.leaving.length = 0;
    this.settled = false;
  }
}
