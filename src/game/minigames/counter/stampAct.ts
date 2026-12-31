import { PAGE } from '../../art/passport/booklet.ts';
import { closeUp } from '../../art/passport/documents.ts';
import { OFFICIALS } from '../../art/passport/faces.ts';
import { INK, label } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';
import type { Act, Counter } from '../counter.ts';
import { Beat, type Hit } from './beat.ts';
import { keycap, office } from './desk.ts';

/** Pixels a second. */
const SPEED = 144;
const RING = 46;
const LINES = ['Page one. Do not be late for page two.', 'Good. Again.', 'My mother kept time for a dance teacher.', 'The ink likes you.', 'Last page. Do not get excited.'] as const;
const SAHAY = { ...OFFICIALS.vohra, look: { ...OFFICIALS.vohra.look, hair: 'tied' as const, glasses: 'round' as const, skin: 4 } };

function page(number: number): Pix {
  const p = new Pix(PAGE.w, PAGE.h);
  p.rect(2, 2, PAGE.w - 2, PAGE.h - 2, INK, 0.3);
  p.rect(0, 0, PAGE.w - 2, PAGE.h - 2, '#f4efe0');
  p.rect(0, 0, PAGE.w - 2, 1, '#ffffff');
  for (let y = 14; y < PAGE.h - 12; y += 8) p.rect(8, y, 90 - (y * 7) % 30, 1, '#c9c2ae');
  p.text(8, 5, 'FILE DL-26-4471', '#8a7a62');
  p.text(PAGE.w - 34, 5, `PAGE ${number}`, '#8a7a62');
  return p;
}

/** What thirty-one years of care have left of the rubber. `faint` is one of his own. */
function mark(faint: boolean): Pix {
  const p = new Pix(48, 30);
  const color = faint ? '#b08a94' : '#a8322b';
  p.rect(0, 0, 48, 30, color);
  p.clear(1, 1, 46, 28);
  p.rect(3, 3, 42, 24, color);
  p.clear(4, 4, 40, 22);
  label(p, 24, 6, 'PERMIT', color);
  label(p, 24, 12, 'HOUSE', color);
  p.rect(8, 18, 32, 1, color);
  label(p, 24, 20, 'GRANTED', color);
  if (faint) for (let y = 2; y < 30; y += 3) p.clear((y * 7) % 20, y, 24, 1);
  return p;
}

const dot = (kind: Hit | null, lit: boolean): Pix => {
  const p = new Pix(15, 15);
  p.oval(7, 7, 7, 7, INK);
  p.oval(7, 7, 6, 6, kind === 'clean' ? '#4fbf6a' : kind === 'fair' ? '#f0c04a' : kind === 'miss' ? '#8a5a52' : lit ? '#ffd24a' : '#c43c33');
  if (!kind) p.oval(5, 5, 2, 1, '#ffffff', 0.6);
  return p;
};

/** Mrs. Sahay turns the pages. He has the stamp. It is the only dance that this building knows. */
export class StampAct implements Act {
  private readonly beat: Beat;
  private page = -1;
  private inks = 0;
  private after = 0;

  constructor(private readonly table: Counter) {
    this.beat = new Beat(Math.floor(Math.random() * 5));
  }

  private get lane(): number { return this.table.h - 58; }
  private get at(): { x: number; y: number } { return { x: Math.round(this.table.w / 2 - PAGE.w / 2) - 20, y: Math.max(28, this.lane - PAGE.h - 12) }; }

  paint(): void {
    const { table, lane } = this;
    const back = office(table.w, table.h, lane - 40);
    back.rect(0, lane - 7, table.w, 31, INK);
    back.rect(0, lane - 6, table.w, 29, '#4a2f22');
    back.rect(0, lane + 8, table.w, 1, '#8a5a3a');
    back.oval(RING + 7, lane + 8, 13, 13, '#ffd24a');
    back.oval(RING + 7, lane + 8, 11, 11, '#4a2f22');
    table.stick('back', back, 0, 0, 1);
    table.stick('sahay', closeUp(SAHAY, { yaw: -0.4, nod: 1 }, '#7a4a6a'), table.w - 142, lane - 160, 4, 2);
    table.stick('key', keycap('SPACE', false), RING - 9, lane + 27, 9);
    this.page = -1;
    this.show();
  }

  step(dt: number): void {
    const { table, beat } = this;
    if (beat.over) return this.linger(dt);
    for (const hit of beat.step(dt, table.hit('go', 'space'))) this.land(hit);
    if (beat.over) return this.close();
    this.show();
  }

  private land(hit: Hit): void {
    const { table, at } = this;
    if (hit === 'miss') return table.sounds.cue('tick', { volume: 0.05, rate: 0.6 });
    table.sounds.cue('stamp', { volume: hit === 'clean' ? 0.22 : 0.12, rate: hit === 'clean' ? 1 : 0.85 });
    table.cameras.main.shake(70, hit === 'clean' ? 0.0022 : 0.001);
    const n = this.inks++;
    const slip = hit === 'clean' ? 0 : 7;
    table.stick('ink' + n, mark(slip > 0), at.x + 8 + (n % 2) * 52 + slip, at.y + 22 + (n % 3) * 40 + slip, 20 + n);
  }

  private show(): void {
    const { table, beat, lane, at } = this;
    if (beat.page !== this.page) this.turn(beat.page);
    for (const [i, { at: when, hit }] of beat.marks.entries()) {
      const x = RING + (when - beat.time) * SPEED;
      const name = 'dot' + i;
      if (x < -20 || x > table.w + 20) table.children.getByName(name)?.destroy();
      else table.stick(name, dot(hit, Math.abs(when - beat.time) < 0.1), x, lane + 1, 10);
    }
    table.stick('page', page(this.page + 1), at.x, at.y, 15);
    table.tell({ title: 'Counter C · Every page', stats: [['Stamps', String(this.inks)]], hint: 'Space when a dot is in the ring. Mrs. Sahay turns the pages' });
  }

  private turn(next: number): void {
    const { table } = this;
    this.page = next;
    for (let i = 0; i < this.inks; i++) table.children.getByName('ink' + i)?.destroy();
    if (next) table.sounds.cue('whoosh', { volume: 0.05, rate: 1.5 });
    table.say(LINES[next % LINES.length], table.w - 100, this.lane - 142, 2.6);
  }

  private close(): void {
    const { table, beat } = this;
    const good = beat.share > 0.7;
    if (good) table.sounds.cue('level-up', { volume: 0.1 });
    table.tell({ title: 'Counter C · Every page', shout: good ? 'In step' : 'Stamped, more or less', tone: good ? 'gold' : 'info', hint: 'E to go on' });
    table.say(good ? 'Thirty-one years, and I have never once danced with anybody.' : 'The stamps are on the pages. Mostly on ours.', table.w - 100, this.lane - 142, 5);
  }

  private linger(dt: number): void {
    this.after += dt;
    if (this.after > 5 || (this.after > 0.8 && this.table.hit('go', 'space'))) this.table.end();
  }

  result(): ReturnType<Act['result']> {
    return { won: this.beat.share > 0.7, score: Math.round(this.beat.share * 100) };
  }
}
