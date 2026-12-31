import type Phaser from 'phaser';
import type { Pix } from '../../../art/pix.ts';
import { mixColor } from '../../../light.ts';
import { FINDS, SHORE, Tide, type Find } from '../rules/london.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';
import { local, painted, steering, walking, type Image, type Steering } from './kit.ts';

const PRYCE: Readonly<Partial<Record<Find, string>>> = { ring: 'Do not say anything. Give it to me. No, look first.', pipe: 'Smoked, cursed at and thrown away. Splendid.', plate: 'The bridge on it never existed. Everybody owned it.', coin: 'It bought a loaf, or a lie.', top: 'We do not talk about that one.' };

/** Four hundred years of things that people dropped and swore about. */
export class Mudlark implements Act {
  private readonly tide = new Tide(Math.random);
  private readonly water: Phaser.GameObjects.Graphics;
  private readonly glints: Phaser.GameObjects.Graphics;
  private readonly me: Image;
  private readonly keys: Steering;
  private readonly dig: () => boolean;
  private readonly left: number;
  private readonly top: number;
  private tray = 0;

  constructor(private readonly stage: ActStage) {
    const { w, h, scene } = stage;
    this.left = Math.round((w - SHORE.w) / 2);
    this.top = h - SHORE.h - 34;
    painted(stage, 'beach', w, h, p => this.beach(p, w, h), 0).setOrigin(0).setPosition(0, 0).setTint(mixColor(0xffffff, 0x5a6a9a, stage.dark));
    this.water = scene.add.graphics().setDepth(15);
    this.glints = scene.add.graphics().setDepth(14);
    this.me = stage.me(0, 0, 12, 0);
    local(stage, 'london', 'pryce', this.left + SHORE.w - 24, this.top - 8, 11, 0);
    this.keys = steering(stage);
    this.dig = stage.hold('SPACE E');
    stage.audio.bed('wind', 0.05);
    stage.say('The good things lie far down. So does the water.', w / 2, 84, 3.4);
    this.draw();
  }

  private beach(p: Pix, w: number, h: number): void {
    const { top } = this;
    p.rect(0, 0, w, top, '#6d7078');
    for (let y = 34; y < top - 8; y += 11) for (let x = (y / 11 % 2) * 16; x < w; x += 34) p.box(x, y, 33, 10, '#7a7d84', '#989ba2', '#565962');
    p.rect(0, top - 12, w, 6, '#4a6a4a');
    for (let y = top - 6; y < h; y++) p.rect(0, y, w, 1, y < top + 30 ? '#94846a' : y < top + 72 ? '#877860' : '#766a56');
    pebbles(p, w, top - 6, h);
    for (let i = 0; i < 6; i++) {
      const [x, y] = [30 + i * 74, top + 24 + i % 3 * 26];
      p.oval(x + 3, y + 1, 7, 2, '#5f5646');
      p.box(x, y - 13 + i % 2 * 5, 6, 14 - i % 2 * 5, '#4f4236', '#6f5e4c', '#362c24');
      p.rect(x, y - 5, 6, 3, '#4a6a4a');
    }
    for (let i = 0; i < 9; i++) p.box(w - 74 + i, top - 58 + i * 6, 40, 5, '#a4a7ad', '#c2c5ca', '#6a6d74');
  }

  update(dt: number): void {
    const { tide, stage, keys } = this;
    if (!tide.over) {
      const found = tide.step(dt, keys.x(), keys.y(), this.dig());
      if (found === 'wet') {
        stage.audio.cue('splash', { volume: 0.16 });
        stage.shout('Wet to the knee', 'bad');
      } else if (found) this.found(found.kind);
      if (tide.over) stage.end({ quality: tide.quality, score: tide.worth, words: tide.quality > 0.75 ? 'Mr. Pryce lifts his cap' : tide.worth > 8 ? 'A pocket full of centuries' : 'The river keeps the rest' });
    }
    this.draw();
  }

  private found(kind: Find): void {
    const { stage } = this;
    const { name, worth } = FINDS[kind];
    stage.shout(name, worth > 5 ? 'gold' : worth > 1 ? 'good' : 'info');
    stage.audio.cue(worth > 3 ? 'quest' : worth ? 'pop' : 'clank', { volume: 0.1 });
    painted(stage, 'find-' + kind, 14, 14, p => findOf(p, kind), FRONT).setPosition(24 + this.tray++ * 18, stage.h - 6);
    if (PRYCE[kind]) stage.say(PRYCE[kind], this.left + SHORE.w - 30, this.top - 36, 2.4);
  }

  private draw(): void {
    const { tide, me, stage: { clock, w, h }, left, top, keys, water, glints } = this;
    const digging = this.dig() && !!tide.near;
    me.setPosition(Math.round(left + tide.x), Math.round(top + tide.y + 4 + (digging && Math.floor(clock * 8) % 2 ? 1 : 0))).setFrame(digging ? 0 : walking(clock, keys.x(), keys.y()));
    glints.clear();
    for (const [i, { x, y, found, dug, kind }] of tide.things.entries()) {
      if (found || y > tide.water) continue;
      const flash = Math.sin(clock * (1.6 + i % 3 * 0.4) + i * 2.1);
      const [px, py] = [Math.round(left + x), Math.round(top + y)];
      if (flash > 0.86 - FINDS[kind].worth * 0.03) glints.fillStyle(0xfff6d0, 1).fillRect(px - 2, py, 5, 1).fillRect(px, py - 2, 1, 5);
      if (dug > 0) glints.fillStyle(0x3a3026, 1).fillEllipse(px, py + 2, 10 + dug * 8, 5).fillStyle(0xffd24a, 1).fillRect(px - 8, py - 26, Math.round(16 * Math.min(1, dug / 0.75)), 2);
    }
    const edge = top + tide.water;
    water.clear().fillStyle(0x4a6a70, 0.86).fillRect(0, edge, w, h - edge).fillStyle(0xd8e8e8, 0.8);
    for (let x = 0; x < w; x += 12) water.fillRect(x, Math.round(edge + Math.sin(clock * 1.4 + x * 0.09) * 2), 12, 1);
    water.fillStyle(0x7f9a9c, 0.6);
    for (let i = 0; i < 14; i++) water.fillRect((i * 67 + clock * 9) % w, edge + 8 + i * 13 % 70, 16, 1);
  }

  view(): ReturnType<Act['view']> {
    const { left, worth } = this.tide;
    return { title: 'Low water', stats: [['The tide is back in', `${Math.ceil(left)} s`], ['Found', `${this.tray}, worth ${worth}`]], hint: 'Arrow keys: walk to a glint · Hold Space: scrape · Keep your feet dry' };
  }
}

/** Scattered by a small whirl of numbers, so that no two of them stand in line. */
function pebbles(p: Pix, w: number, from: number, to: number): void {
  let seed = 7919;
  const roll = (most: number): number => (seed = seed * 16807 % 2147483647) % most;
  for (let i = 0; i < 1700; i++) {
    const [x, y, size] = [roll(w), from + roll(to - from), roll(9)];
    const tone = ['#a99a80', '#6f6250', '#bcb098', '#5f5a52', '#93705a', '#c8c2b4'][roll(6)];
    if (size < 7) p.rect(x, y, 1 + size % 3, 1, tone);
    else {
      p.oval(x, y, 2, 1, tone);
      p.rect(x - 1, y + 2, 3, 1, '#574d3e');
    }
  }
}

function findOf(p: Pix, kind: Find): void {
  if (kind === 'pin') p.line(2, 12, 11, 3, '#e8dcb0');
  else if (kind === 'button') { p.oval(7, 7, 5, 5, '#e8dcc0'); for (const [x, y] of [[5, 6], [9, 6], [5, 9], [9, 9]]) p.dot(x, y, '#5a4a38'); }
  else if (kind === 'pipe') { p.rect(1, 9, 9, 2, '#f4f1ea'); p.rect(9, 4, 4, 7, '#f4f1ea'); p.rect(9, 4, 4, 1, '#5a4a38'); }
  else if (kind === 'plate') { p.oval(7, 7, 6, 6, '#f4f8fa'); p.rect(3, 8, 8, 1, '#3f6fb0'); p.line(3, 8, 7, 5, '#3f6fb0'); p.line(7, 5, 11, 8, '#3f6fb0'); }
  else if (kind === 'coin') { p.oval(7, 7, 5, 5, '#a87a3a'); p.oval(7, 7, 3, 3, '#c89a5a'); }
  else if (kind === 'ring') { p.oval(7, 8, 5, 5, '#ffd24a'); p.oval(7, 8, 3, 3, '#3a3026'); p.dot(4, 5, '#ffffff'); }
  else { p.oval(7, 7, 5, 5, '#c8342c'); p.oval(7, 7, 3, 3, '#e8e4da'); }
}
