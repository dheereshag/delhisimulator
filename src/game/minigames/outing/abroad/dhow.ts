import type Phaser from 'phaser';
import type { Pix } from '../../../art/pix.ts';
import { Cargo, DECK, GOODS, type Goods } from '../rules/tropics.ts';
import type { Act, ActStage } from '../stage.ts';
import { backcloth, local, painted, type Image } from './kit.ts';

const SLOT = 34;
const TALL: Readonly<Record<Goods, number>> = { fridge: 28, sack: 13, tyre: 15, fan: 22, biscuits: 13, teapots: 16 };
const CAPTAIN = ['Think of her as a tray.', 'What goes left must go right.', 'Nobody has ever eaten a flat biscuit with joy.', 'She is speaking. She says: “A little to the other side.”'];

/** Everything that a village on another coast has asked for, in the right order. */
export class Dhow implements Act {
  private readonly cargo = new Cargo(Math.random);
  private readonly hull: Image;
  private readonly hook: Phaser.GameObjects.Graphics;
  private readonly loads = new Map<Image, { kind: Goods; slot: number; high: number }>();
  private hanging: Image | null = null;
  private falling = 0;
  private shown = 0;
  private wrong = '';

  constructor(private readonly stage: ActStage) {
    const { w, h, scene } = stage;
    backcloth(stage, 'dubai', { x: 562 - w / 2, y: 40, scale: 1, without: ['dhow', 'dhowBlue', 'crates', 'cratesBlue'] });
    this.water(w, h);
    this.hull = painted(stage, 'hull', 252, 74, hull, 12).setOrigin(0.5, 0.42);
    this.hook = scene.add.graphics().setDepth(14);
    local(stage, 'dubai', 'kurtaMan', 44, h - 84, 10, 9).setScale(1.5);
    stage.press('A LEFT', () => this.cargo.move(-1));
    stage.press('D RIGHT', () => this.cargo.move(1));
    stage.press('SPACE E S DOWN', () => this.drop());
    stage.audio.bed('bazaar', 0.09);
    stage.say('Fourteen things. She must float as straight as a table.', w / 2, 74, 3.6);
    this.hang();
    this.draw();
  }

  /** Behind the hull, and a little of it in front. */
  private water(w: number, h: number): void {
    const behind = this.stage.scene.add.graphics().setDepth(11).fillStyle(0x3f8791, 1).fillRect(0, h - 76, w, 76).fillStyle(0x6a5238, 1).fillRect(0, h - 80, w, 5);
    behind.fillStyle(0x7fc0c4, 0.55);
    for (let i = 0; i < 40; i++) behind.fillRect(i * 83 % w, h - 72 + i * 29 % 70, 8 + i * 7 % 16, 1);
    this.stage.scene.add.graphics().setDepth(18).fillStyle(0x2f6f7a, 0.92).fillRect(0, h - 30, w, 30).fillStyle(0x7fc0c4, 0.7).fillRect(0, h - 30, w, 2);
  }

  private picture(kind: Goods): Image {
    return painted(this.stage, 'load-' + kind, 32, 30, p => load(p, kind), 13);
  }

  private hang(): void {
    const { next } = this.cargo;
    this.hanging = next ? this.picture(next) : null;
  }

  private drop(): void {
    const { cargo, stage, hanging } = this;
    if (cargo.over || !hanging || this.falling > 0) return;
    const { slot, next } = cargo;
    const high = cargo.piles[slot].reduce((sum, kind) => sum + TALL[kind], 0);
    const how = cargo.drop();
    if (how === 'full') return stage.shout('Three high, no more', 'info');
    this.loads.set(hanging, { kind: next!, slot, high });
    this.falling = 0.24;
    stage.audio.cue('bounce', { volume: 0.08 + GOODS[next!].weight * 0.02, rate: 1.3 - GOODS[next!].weight * 0.12 });
    if (how === 'crack') {
      this.wrong = next!;
      stage.audio.cue('clank', { volume: 0.14 });
      stage.shout('Something broke', 'bad');
    } else if (cargo.queue.length % 4 === 1) stage.say(CAPTAIN[Math.floor(cargo.queue.length / 4) % CAPTAIN.length], 60, stage.h - 132, 2.6);
    this.hang();
  }

  update(dt: number): void {
    const { cargo, stage } = this;
    this.falling = Math.max(0, this.falling - dt);
    this.shown += (cargo.lean - this.shown) * Math.min(1, dt * 2.4);
    if (cargo.over && !this.falling) stage.end({ quality: cargo.quality, score: Math.round(cargo.quality * 100), words: cargo.sunk ? 'She has lain down' : Math.abs(cargo.lean) < 0.15 && !this.wrong ? 'As straight as a table' : 'She leans, but she goes' });
    this.draw();
  }

  private draw(): void {
    const { cargo, stage: { w, h, clock }, hull: boat, hook, hanging } = this;
    const angle = this.shown * 0.24 + Math.sin(clock * 0.9) * 0.008;
    const [cx, cy] = [w / 2, h - 58 + Math.sin(clock * 1.3) * 1.2];
    boat.setPosition(cx, cy).setRotation(angle);
    for (const [image, { slot, high }] of this.loads) {
      const [dx, dy] = [(slot - (DECK.slots - 1) / 2) * SLOT, -high - 2];
      image.setPosition(cx + dx * Math.cos(angle) - dy * Math.sin(angle), cy + dx * Math.sin(angle) + dy * Math.cos(angle)).setRotation(angle);
    }
    const x = Math.round(cx + (cargo.slot - (DECK.slots - 1) / 2) * SLOT);
    hook.clear();
    if (!hanging) return;
    hanging.setPosition(x, 92 + Math.sin(clock * 2) * 1.5);
    hook.fillStyle(0x3a3f4c, 1).fillRect(x, 0, 1, 62).fillStyle(0xffe08a, 0.25).fillRect(x - SLOT / 2, 92, SLOT, h - 150);
  }

  view(): ReturnType<Act['view']> {
    const { cargo } = this;
    const [, after] = cargo.queue;
    return { title: 'Loading the boat', stats: [['On the hook', cargo.next ? GOODS[cargo.next].name : 'Nothing'], ['Then', after ? GOODS[after].name : 'Tea'], ['Left', String(cargo.queue.length)]], meters: [{ label: 'Level', value: Math.round((1 - Math.abs(cargo.lean)) * 20) / 20, tone: Math.abs(cargo.lean) < 0.4 ? 'good' : 'bad' }], hint: 'Left and right: where · Space: let it down · Nothing heavy on biscuits or teapots' };
  }
}

function hull(p: Pix): void {
  p.rect(18, 26, 216, 5, '#c89a5a');
  for (let y = 0; y < 36; y++) p.rect(4 + y * y * 0.026, 30 + y, 244 - Math.floor(y * y * 0.026) * 2, 1, y < 3 ? '#e8c04a' : y < 7 ? '#3f7a8a' : y % 5 ? '#8a5a34' : '#6a4226');
  for (const x of [2, 240]) p.rect(x, 14, 9, 20, '#8a5a34');
  for (let i = 0; i < 8; i++) p.oval(34 + i * 26, 46, 4, 4, '#2a2a30');
}

function load(p: Pix, kind: Goods): void {
  const foot = 30;
  if (kind === 'fridge') {
    p.box(6, foot - 28, 20, 28, '#eef2f4', '#ffffff', '#a8b0b4');
    p.rect(6, foot - 19, 20, 1, '#a8b0b4');
    p.rect(22, foot - 16, 2, 6, '#8d959c');
  } else if (kind === 'sack') {
    p.oval(16, foot - 6, 14, 6, '#c8a878');
    p.oval(15, foot - 8, 11, 4, '#e0c498');
    p.rect(11, foot - 7, 9, 2, '#a83a2a');
  } else if (kind === 'tyre') {
    for (const y of [4, 11]) {
      p.oval(16, foot - y, 13, 3, '#26262c');
      p.oval(16, foot - y - 1, 6, 1, '#5a5a64');
    }
  } else if (kind === 'fan') {
    p.oval(16, foot - 14, 8, 8, '#8ab4c8');
    p.oval(16, foot - 14, 6, 6, '#cfe4ee');
    for (const [x, y] of [[16, 18], [12, 11], [20, 11]]) p.oval(x, foot - y, 2, 2, '#3f7f9a');
    p.rect(9, foot - 5, 14, 5, '#3f7f9a');
  } else if (kind === 'biscuits') {
    p.box(5, foot - 13, 22, 13, '#e8c04a', '#fff0a0', '#9a7420');
    p.oval(16, foot - 7, 4, 4, '#b8763a');
  } else {
    p.box(4, foot - 16, 24, 16, '#b88a5a', '#dcb484', '#7a5634');
    p.oval(15, foot - 8, 5, 4, '#c8d8e0');
    p.line(20, foot - 9, 24, foot - 12, '#c8d8e0');
  }
}
