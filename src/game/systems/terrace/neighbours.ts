import type Phaser from 'phaser';
import { folk, POSE } from '../../art/landmarks/folk.ts';
import { chat, terraceOf, type Neighbour } from '../../life/rooftop.ts';
import { grounded } from '../../life/kites.ts';
import { registerSprite } from '../../textures.ts';
import type { SimState } from '../../types.ts';
import { skyAt } from '../../weather.ts';
import { kiteFrame, kiteSheet, PAPERS, type PaperId } from '../../minigames/kite/art.ts';
import { drawRope } from '../../minigames/kite/ropes.ts';
import { hang } from '../../minigames/kite/string.ts';
import type { World } from '../world.ts';
import { CHATS } from './lines.ts';
import type { Part } from './part.ts';
import { at, DAMP, EDGE } from './spots.ts';

interface Person {
  id: Neighbour;
  name: string;
  x: number;
  y: number;
  /** Hours of the day when somebody is on that roof. */
  hours: readonly (readonly [from: number, to: number])[];
  paper?: PaperId;
  wall: { x: number; y: number };
}

/** The other roofs. Rain sends everybody down. */
const PEOPLE: readonly Person[] = [
  { id: 'pappu', name: 'Pappu', x: 134, y: 127, hours: [[15.5, 18.4]], paper: 'homework', wall: { x: 134, y: 174 } },
  { id: 'sharma', name: 'Mr Sharma', x: 222, y: 127, hours: [[6.2, 9], [16.5, 18.7]], wall: { x: 210, y: 192 } },
  { id: 'neha', name: 'Neha', x: 428, y: 127, hours: [[16.5, 18.9]], paper: 'sitara', wall: { x: 410, y: 174 } },
];
const SMALL = 6;
const KITE_BOX = Math.ceil(SMALL * 2.7) | 1;

interface Figure { person: Person; sprite: Phaser.GameObjects.Sprite; kite: Phaser.GameObjects.Sprite | null; phase: number }

const upNow = ({ hours }: Pick<Person, 'hours'>, { day, minuteOfDay }: SimState): boolean =>
  skyAt(day, minuteOfDay).rain < DAMP && hours.some(([from, to]) => minuteOfDay >= from * 60 && minuteOfDay < to * 60);

/** People on the roofs across the lane, some with a kite up. */
export class Neighbours implements Part {
  private readonly world: World;
  private readonly figures: Figure[];
  private readonly strings: Phaser.GameObjects.Graphics;
  private age = 0;

  constructor(world: World) {
    this.world = world;
    this.strings = world.scene.add.graphics().setDepth(at(0, 128).y);
    this.figures = PEOPLE.map((person, i) => this.settle(person, i));
    this.sync();
  }

  private settle(person: Person, index: number): Figure {
    const { scene } = this.world;
    const { id, name, x, y, paper, wall } = person;
    if (id !== 'neha') registerSprite(scene, 'terrace-' + id, folk[id === 'pappu' ? 'boy' : 'uncleSweater']);
    const spot = at(x, y);
    const sprite = scene.add.sprite(spot.x, spot.y, id === 'neha' ? 'person-neha' : 'terrace-' + id, 0).setOrigin(0.5, 1).setDepth(spot.y);
    this.world.addSpot({
      id: 'terrace-' + id, prompt: () => sprite.visible ? `Talk to ${name} across the lane` : null, radius: 24, at: at(wall.x, wall.y), use: () => this.talk(person, sprite),
    });
    return { person, sprite, kite: paper ? this.kite(paper, spot) : null, phase: index * 2.2 };
  }

  private kite(paper: PaperId, { x, y }: { x: number; y: number }): Phaser.GameObjects.Sprite {
    const key = 'terrace-kite-' + paper;
    registerSprite(this.world.scene, key, { ...kiteSheet(PAPERS[paper], SMALL), w: KITE_BOX, h: KITE_BOX });
    return this.world.scene.add.sprite(x, y - 60, key, 0).setDepth(at(0, 129).y);
  }

  private talk({ id, name }: Person, sprite: Phaser.GameObjects.Sprite): void {
    const { world } = this;
    const talks = terraceOf(world.state).talks[id] ?? 0;
    const fresh = terraceOf(world.state).talkedOn[id] !== world.state.day;
    const words = CHATS[id][(fresh ? talks : talks - 1) % CHATS[id].length];
    world.shout(words, { x: sprite.x, y: sprite.y }, name, 4200);
    if (!fresh) return;
    world.apply(state => chat(state, id));
    world.float('+4 fun', 'good');
    if (id !== 'sharma') sprite.setFrame(0);
  }

  private sync(): void {
    for (const { person, sprite, kite } of this.figures) {
      const up = upNow(person, this.world.state);
      sprite.setVisible(up);
      kite?.setVisible(up && !grounded(this.world.state));
    }
  }

  time(): void {
    this.sync();
  }

  update(dt: number): void {
    this.age += dt;
    this.strings.clear();
    const { day, minuteOfDay } = this.world.state;
    const lean = Math.max(-1, Math.min(1, skyAt(day, minuteOfDay).wind / 30));
    for (const figure of this.figures) {
      if (!figure.sprite.visible) continue;
      if (figure.kite?.visible) this.fly(figure, figure.kite, lean);
      else if (figure.person.id === 'sharma') figure.sprite.setFrame(this.age % 9 < 1.4 ? POSE.cheer : Math.floor(this.age / 5) % 2 ? 6 : 0);
    }
  }

  /** Slow circles with a tug now and then: enough to look like somebody is thinking about it. */
  private fly({ sprite, phase }: Figure, kite: Phaser.GameObjects.Sprite, lean: number): void {
    const t = this.age * 0.8 + phase;
    const x = sprite.x + lean * 46 + Math.sin(t) * 24 + Math.sin(t * 2.3) * 7;
    const y = at(0, 50).y + Math.cos(t * 1.4) * 15 - Math.max(0, Math.sin(t * 0.7)) * 14;
    const heading = -Math.PI / 2 + Math.cos(t) * 0.7 + Math.sin(t * 3.1) * 0.25;
    kite.setPosition(Math.round(x), Math.round(y)).setFrame(kiteFrame(heading, 0));
    const hands = { x: sprite.x + 3, y: sprite.y - 15 };
    drawRope(this.strings, hang(hands, { x, y }, 0.12, lean * 10), { left: EDGE.left, top: EDGE.top, right: EDGE.right, bottom: EDGE.bottom }, 0xfff6de);
    if (Math.floor(this.age * 2 + phase) % 5) sprite.setFrame(lean > 0 ? 9 : 6);
  }
}
