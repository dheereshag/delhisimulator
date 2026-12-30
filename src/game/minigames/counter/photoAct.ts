import { closeUp, mugshot } from '../../art/passport/documents.ts';
import { OFFICIALS } from '../../art/passport/faces.ts';
import { INK } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';
import { figureOf, type Figure } from '../../life/body.ts';
import { FACES, REMARKS, type Face } from '../../life/papers.ts';
import type { Act, Counter } from '../counter.ts';
import { office, stack } from './desk.ts';
import { Pose, ROOM } from './pose.ts';

const VIEW = { w: 140, h: 142 } as const;
const [ACROSS, DOWN] = [34, 24];

/** The wall of the booth, with a hole where he is. */
function booth(w: number, h: number, left: number, top: number): Pix {
  const p = office(w, h, h - 46);
  p.rect(left - 9, top - 9, VIEW.w + 18, VIEW.h + 18, INK);
  p.rect(left - 8, top - 8, VIEW.w + 16, VIEW.h + 16, '#4a5258');
  p.rect(left - 8, top - 8, VIEW.w + 16, 1, '#7d878e');
  for (const dx of [-5, VIEW.w + 2]) for (const dy of [-5, VIEW.h + 2]) p.rect(left + dx, top + dy, 3, 3, '#2a3034');
  p.clear(left, top, VIEW.w, VIEW.h);
  stack(p, 14, h - 46, 9);
  stack(p, w - 66, h - 46, 6);
  return p;
}

/** Where his face ought to be, in small patient dashes. */
function guide(near: boolean): Pix {
  const p = new Pix(92, 112);
  for (let i = 0; i < 64; i++) {
    const a = i / 64 * Math.PI * 2;
    if (i % 4 < 2) p.rect(45 + Math.cos(a) * 43, 55 + Math.sin(a) * 53, 2, 2, near ? '#4fbf6a' : '#e0604f');
  }
  return p;
}

const lamp = (on: boolean): Pix => {
  const p = new Pix(20, 12);
  p.rect(0, 0, 20, 12, INK);
  p.rect(1, 1, 18, 10, on ? '#ff5a4a' : '#5a2a28');
  p.rect(2, 2, 8, 2, on ? '#ffd0c0' : '#7a4440');
  return p;
};

/** A photograph that will be looked at by every official for ten years, taken by somebody who wants his tea. */
export class PhotoAct implements Act {
  private readonly pose = new Pose(Math.random);
  private readonly figure: Figure;
  private order = -1;
  private seen = '';
  private after = 0;

  constructor(private readonly table: Counter) {
    this.figure = figureOf(table.life);
  }

  private get left(): number { return Math.round(this.table.w / 2 - VIEW.w / 2); }
  private get top(): number { return Math.round(this.table.h / 2 - VIEW.h / 2) - 6; }

  paint(): void {
    const { table, left, top } = this;
    this.seen = '';
    const cloth = new Pix(VIEW.w, VIEW.h);
    cloth.rect(0, 0, VIEW.w, VIEW.h, '#e8eef2');
    for (let x = 12; x < VIEW.w; x += 25) cloth.rect(x, 0, 2, VIEW.h, '#d3dce2');
    table.stick('cloth', cloth, left, top, 1);
    table.stick('booth', booth(table.w, table.h, left, top), 0, 0, 10);
    table.stick('bobby', closeUp({ ...OFFICIALS.vohra, look: { ...OFFICIALS.vohra.look, hair: 'crop', hairColor: 0, glasses: 'square' } }, {}, '#e07a4a'), left - 92, table.h - 104, 12);
    this.show();
  }

  step(dt: number): void {
    const { table, pose } = this;
    if (pose.taken) return this.linger(dt);
    pose.step(dt, { x: table.axis('left', 'right'), y: table.axis('up', 'down'), hold: table.held.has('space') || table.held.has('go') });
    const order = pose.orders.indexOf(pose.order);
    if (order !== this.order) {
      this.order = order;
      table.sounds.cue('tick', { volume: 0.05 });
      table.say(pose.order.words, this.left - 62, table.h - 104);
    }
    if (pose.taken) return this.flash(pose.taken);
    this.show();
  }

  private show(): void {
    const { table, pose, left, top } = this;
    const near = pose.off <= ROOM;
    const mouth = pose.startle > 0.3 ? 'open' as const : pose.smile > 0.5 ? 'smile' as const : 'shut' as const;
    const blink = pose.water >= 1 || (pose.water > 0.6 && Math.floor(pose.time * 9) % 3 === 0);
    const mien = { yaw: pose.x * 0.35, nod: Math.round(pose.y * 2), blink, mouth, flush: pose.water > 0.7 ? 0.5 : 0 };
    const seen = JSON.stringify([mien.yaw.toFixed(1), mien.nod, blink, mouth, mien.flush]);
    const [x, y] = [left + VIEW.w / 2 - 60 + pose.x * ACROSS, top + VIEW.h - 112 + pose.y * DOWN];
    if (seen !== this.seen) table.stick('head', closeUp(this.figure, mien, this.figure.outfit === 'formal' ? '#e8edf2' : '#5f7f9a'), x, y, 5, 2);
    else (table.children.getByName('head') as Phaser.GameObjects.Image).setPosition(Math.round(x), Math.round(y));
    this.seen = seen;
    table.stick('guide', guide(near), left + VIEW.w / 2 - 46 + pose.order.x * ACROSS, top + VIEW.h - 122 + pose.order.y * DOWN, 6);
    table.stick('lamp', lamp(pose.lamp), left + VIEW.w / 2 - 10, top - 22, 12);
    table.tell({
      title: 'Counter A · The photograph', hint: 'Arrows: stay in the frame · Hold Space: a straight face. Eyes water after two seconds',
      meters: [{ label: 'Smile', value: Math.round(pose.smile * 20) / 20, tone: pose.smile > 0.5 ? 'bad' : 'good' }, { label: 'Tears', value: Math.round(pose.water * 20) / 20, tone: pose.water > 0.7 ? 'bad' : 'info' }],
    });
  }

  private flash(face: Face): void {
    const { table, left, top } = this;
    table.sounds.cue('shutter', { volume: 0.2 });
    table.cameras.main.flash(420, 255, 255, 255);
    table.children.getByName('guide')?.destroy();
    table.children.getByName('head')?.destroy();
    const print = new Pix(46, 62);
    print.rect(0, 0, 46, 62, '#ffffff');
    const shot = mugshot(this.figure, face);
    for (let i = 0; i < 40 * 48; i++) {
      const [r, g, b] = shot.data.subarray(i * 4);
      print.dot(3 + i % 40, 3 + Math.floor(i / 40), '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'));
    }
    print.text(8, 54, 'DELHI 26', '#8a8a92');
    table.stick('print', print, left + VIEW.w / 2 - 46, top + 9, 20, 2);
    table.say(REMARKS[face][0], left - 62, table.h - 104, 6);
    table.tell({ title: 'Counter A · The photograph', shout: face === 'calm' ? 'Perfectly normal' : 'Good for ten years', tone: face === 'calm' ? 'gold' : 'bad', hint: 'E to live with it' });
  }

  private linger(dt: number): void {
    this.after += dt;
    if (this.after > 6 || (this.after > 0.8 && this.table.hit('go', 'space'))) this.table.end();
  }

  result(): ReturnType<Act['result']> {
    const face = this.pose.taken ?? 'surprised';
    return { won: face === 'calm', score: Number(face === 'calm'), extra: { face: FACES.indexOf(face) } };
  }
}
