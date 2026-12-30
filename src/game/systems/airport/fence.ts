import type Phaser from 'phaser';
import { FIELD, lamps, LOOKOUT, paintField } from '../../art/airport/field.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import { CAB, flightDay, mayEnter } from '../../life/flights/hall.ts';
import { PLANE_IDS, PLANES, sat, spot, spotted } from '../../life/flights/sky.ts';
import { flightsOf } from '../../life/flights/state.ts';
import { canvas } from '../../minigames/gym/picture.ts';
import { DEPTH_GLOW } from '../depth.ts';
import { Clutter } from '../garage/props.ts';
import type { World } from '../world.ts';
import { Flyer, prop } from './people.ts';
import type { Skies } from './skies.ts';

const BOY = 'Chintu, eleven, chief of planes';
const SIGN = { x: 432, y: 1812 } as const;
/** Between these two one can read a tail. */
const READABLE = { from: 120, to: 640 } as const;

/** A wall, two children, a crate to stand on, and the end of the runway. */
export class Fence {
  private readonly clutter: Clutter;
  private readonly lamps: Phaser.GameObjects.Image;
  private readonly children: Flyer[];
  private day = 1;

  constructor(private readonly world: World, private readonly skies: Skies, private readonly enter: () => void) {
    const clutter = this.clutter = new Clutter(world);
    clutter.image(world.scene.add.image(FIELD.x, FIELD.y, canvas(world.scene, 'airport-field', paintField())).setOrigin(0).setDepth(1.1));
    this.lamps = clutter.image(world.scene.add.image(FIELD.x, FIELD.y, canvas(world.scene, 'airport-lamps', lamps())).setOrigin(0).setDepth(DEPTH_GLOW).setAlpha(0));
    clutter.image(prop(world, 'crate', { x: LOOKOUT.x + 2, y: LOOKOUT.y + 3 }));
    clutter.image(prop(world, 'roadsign', SIGN));
    clutter.wall(SIGN.x - 18, SIGN.y - 5, 36, 5);
    this.children = [new Flyer(world, 'crowd5', { x: LOOKOUT.x + 18, y: LOOKOUT.y + 20 }).face('left'), new Flyer(world, 'crowd15', { x: LOOKOUT.x + 32, y: LOOKOUT.y + 34 }).face('left')];
    this.spots();
  }

  private spots(): void {
    const { world, clutter } = this;
    clutter.spot({ id: 'fly:fence', at: LOOKOUT, radius: 26, prompt: () => this.plane ? 'Read the tail and write it down' : 'Stand on the crate and wait', use: () => this.plane ? this.write() : this.wait() });
    clutter.spot({ id: 'fly:chintu', at: this.children[0], radius: 15, prompt: () => this.alone ? null : 'The chief of planes', speaker: BOY, use: () => this.chat() });
    clutter.spot({ id: 'fly:sign', at: SIGN, radius: 30, riding: true, prompt: () => !this.open ? 'Airport, 200 m' : world.state.riding ? 'Into the airport · leave the scooter · ₹200 a day' : 'Into the airport', use: () => this.open ? this.enter() : this.early() });
  }

  private get open(): boolean {
    return mayEnter(this.world.state);
  }

  /** It is past nine, and he has been fetched in by his ears. */
  private get alone(): boolean {
    return !this.children[0].image.visible;
  }

  private get plane(): boolean {
    const { landing } = this.skies;
    return !!landing && landing.body.x > READABLE.from && landing.body.x < READABLE.to;
  }

  private write(): void {
    const { world, skies: { landing } } = this;
    if (!landing) return;
    const { id } = landing;
    const { name, line } = PLANES[id];
    if (spotted(world.state, id)) return this.alone ? world.speak(`${name}. We have that one.`) : world.shout(`${name}. We have that one. We have it six times.`, this.children[0], BOY);
    world.apply(state => spot(state, id));
    const count = flightsOf(world.state).spotted.length;
    world.audio.cue(count === PLANE_IDS.length ? 'quest' : 'coin');
    world.toast(name, { text: `${line} ${count} of ${PLANE_IDS.length} in the notebook.`, icon: 'fly-plane', tone: count === PLANE_IDS.length ? 'gold' : 'good' });
    if (count === PLANE_IDS.length && !this.alone) world.shout('All of them. You can have my seat on the wall. I will be a pilot, and then I will wave with the wing.', this.children[0], BOY, 5200);
  }

  private wait(): void {
    const { world } = this;
    const fresh = flightsOf(world.state).spottedOn !== world.state.day;
    world.apply(sat);
    this.skies.soon();
    if (fresh) return world.speak('Behind the wall something enormous is trying to land quietly. Nobody here ever wants to go home before the next one.', 4400);
    world.speak('The next one is always a little later than you can bear.', 2600);
  }

  private chat(): void {
    const { state } = this.world;
    const missing = PLANE_IDS.filter(id => !spotted(state, id));
    const [next] = missing;
    const hints: Partial<Record<string, string>> = { old: 'Only on Sundays, in the daytime. It is older than my grandfather and louder.', cargo: 'After eight in the evening. No windows. My sister thinks that it is sad.', dawn: 'Before eight in the morning. I am not allowed to see it. You have to tell me.' };
    const words = !next ? 'Nothing is missing. Now we only look.' : hints[missing.find(id => hints[id]) ?? ''] ?? `We still need “${PLANES[next].name}”. Do not blink.`;
    this.world.shout(words, this.children[0], BOY, 4200);
  }

  private early(): void {
    const { world } = this;
    world.speak(flightDay(world.state) ? `They let me in from three in the morning on, and not after the gate has shut. The cab costs ₹${CAB.price} and I would not have to steer.` : 'Two hundred metres to everywhere else. You need a ticket. The phone has an app for that.', 4200);
  }

  update(dt: number): void {
    const { landing } = this.skies;
    for (const one of this.children) {
      one.update(dt);
      if (landing) one.pose(landing.body.x < 640 && landing.body.x > 80 && landing.clock % 0.5 < 0.25 ? POSE.cheer : POSE.clap);
      else if (Math.random() < dt * 0.4) one.face(Math.random() < 0.6 ? 'left' : 'down');
    }
  }

  light(day: number): void {
    this.day = day;
    this.lamps.setAlpha(1 - this.day);
    const late = this.world.state.minuteOfDay > 21 * 60 || this.world.state.minuteOfDay < 7 * 60;
    for (const one of this.children) one.image.setVisible(!late);
  }

  destroy(): void {
    this.clutter.clear();
    for (const one of this.children) one.destroy();
  }
}
