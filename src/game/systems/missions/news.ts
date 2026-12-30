import type Phaser from 'phaser';
import { MISSION_PROPS } from '../../art/missions.ts';
import { NODES, route } from '../../city/paths.ts';
import { badNews, deliverNews, DISTRICTS, SAMOSA, treat, type News } from '../../life/respect.ts';
import { stageAt } from '../../places.ts';
import { Actor } from '../encounters/actor.ts';
import type { Point, Spot, World } from '../world.ts';
import { inSight } from './kit.ts';
import { away } from './run.ts';

const HOURS = { from: 7 * 60, to: 12 * 60 } as const;
const [SPEED, OUT_OF_SIGHT, CALLING, PAUSE] = [92, 260, 95, 5] as const;
/** How far he turns off his way for somebody, and how near he stops. */
const [DETOUR, BESIDE] = [420, 40] as const;

const headline = ({ from, points }: News): string => points > 0
  ? `Have you heard? He did a good thing in ${DISTRICTS[from].name}! That one, there!`
  : `Have you heard what he did in ${DISTRICTS[from].name}? I have! Everybody will!`;

/** News travels by bicycle. It is a small boy, and he does not ring the bell, he is the bell. */
export class NewsBoy {
  private boy: Actor | null = null;
  private bicycle: Phaser.GameObjects.Image | null = null;
  private spot: Spot | null = null;
  private called = false;
  private age = 0;
  private way: readonly Point[] = [];
  /** Seconds that he stands still, because an audience has to be enjoyed. */
  private pause = 0;

  constructor(private readonly world: World) {}

  /** Comes by in the morning when there is something to tell. Somebody who is indoors hears it from the street. */
  time(): void {
    const { state, player } = this.world;
    const due = state.life.respect.news.some(({ day }) => day <= state.day);
    if (!due || this.boy || state.minuteOfDay < HOURS.from) return;
    if (state.minuteOfDay >= HOURS.to) return this.tell();
    if (state.zone === 'street' && !stageAt(player.x, player.y)) this.ride();
  }

  private ride(): void {
    const { world, world: { player } } = this;
    const near = Object.keys(NODES).filter(id => /^[a-z]+[0-9]?$/i.test(id)).sort((a, b) => away(NODES[a], player) - away(NODES[b], player));
    const from = near.find(id => away(NODES[id], player) > OUT_OF_SIGHT);
    const to = near.filter(id => away(NODES[id], player) > OUT_OF_SIGHT).find(id => from && away(NODES[id], NODES[from]) > OUT_OF_SIGHT);
    if (!from || !to || !near[0]) return;
    const way = [...route(from, near[0]).map(id => NODES[id]), ...this.detour(NODES[near[0]]), ...route(near[0], to).slice(1).map(id => NODES[id])];
    if (way.length < 2) return;
    this.boy = new Actor(world, 'newsboy', way[0], 'The newspaper boy', 'stand');
    this.boy.lift = 7;
    this.bicycle = world.scene.add.image(way[0].x, way[0].y, MISSION_PROPS, 'bicycle:0').setOrigin(0.5, 1);
    [this.called, this.age, this.pause] = [false, 0, 0];
    this.pedal(way.slice(1));
    this.spot = world.addSpot({
      id: 'newsboy', radius: 40, at: this.boy, speaker: 'The newspaper boy', riding: false,
      prompt: () => badNews(world.state) ? `Give him a samosa, so that he cannot talk · ₹${SAMOSA}` : null,
      use: () => this.feed(),
    });
  }

  /** Not every street has a corner of its own. He turns off for an audience, and comes back the same way. */
  private detour(corner: Point): Point[] {
    const { world, world: { player } } = this;
    const gap = away(corner, player);
    if (gap < CALLING / 2 || gap > DETOUR || !inSight(world, corner, player)) return [];
    const share = 1 - BESIDE / gap;
    return [{ x: corner.x + (player.x - corner.x) * share, y: corner.y + (player.y - corner.y) * share }, corner];
  }

  private pedal(way: readonly Point[]): void {
    this.way = way;
    const [next, ...rest] = way;
    if (!next) return this.leave();
    this.boy?.walk(next, SPEED, () => this.pedal(rest));
  }

  private feed(): void {
    const { world } = this;
    if (world.state.balanceInr < SAMOSA) return world.speak('I have less than a samosa. That will also be in the news.', 2600);
    world.apply(treat);
    world.audio.cue('crunch');
    world.shout('Mmf. Mmmf mmf.', this.boy!, 'The newspaper boy', 2600);
    this.called = true;
  }

  update(dt: number): void {
    const { boy, bicycle, world: { player } } = this;
    if (!boy || !bicycle) return;
    this.age += dt;
    if (this.pause > 0 && (this.pause -= dt) <= 0) this.pedal(this.way);
    const before = boy.x;
    boy.update(dt);
    bicycle.setPosition(Math.round(boy.x), Math.round(boy.y) + 2).setDepth(boy.y - 0.1).setFrame(`bicycle:${this.pause > 0 ? 0 : Math.floor(this.age * 6) % 2}`);
    if (Math.abs(boy.x - before) > 0.05) bicycle.setFlipX(boy.x < before);
    if (!this.called && away(boy, player) < CALLING && inSight(this.world, boy, player)) this.call(boy);
    // Whatever happens to him on the way, the news arrives.
    if (this.age > 45) this.leave();
  }

  private call(boy: Actor): void {
    this.called = true;
    this.pause = PAUSE;
    boy.stay('wave');
    const { world } = this;
    const [first] = world.state.life.respect.news.filter(({ day }) => day <= world.state.day);
    if (!first) return;
    world.audio.cue('bell', { volume: 0.12 });
    world.shout(headline(first), boy, boy.name, 4200);
  }

  private leave(): void {
    this.tell();
    this.clear();
  }

  private tell(): void {
    const { world } = this;
    const { state, told } = deliverNews(world.state);
    if (!told.length) return;
    world.apply(() => state);
    const { to, points } = told[0];
    if (points) world.toast(points > 0 ? 'You are well spoken of' : 'You are spoken of', { text: `${DISTRICTS[to].name} has heard about it`, icon: 'respect', tone: points > 0 ? 'good' : 'info' });
  }

  private clear(): void {
    this.boy?.destroy();
    this.bicycle?.destroy();
    if (this.spot) this.world.removeSpot(this.spot);
    this.boy = this.bicycle = this.spot = null;
  }

  destroy(): void {
    this.clear();
  }
}
