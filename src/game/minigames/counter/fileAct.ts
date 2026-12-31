import { closeUp, paintPaper, SHEET, signature } from '../../art/passport/documents.ts';
import { OFFICIALS } from '../../art/passport/faces.ts';
import { INK, label } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';
import { figureOf } from '../../life/body.ts';
import { paperOf, papersOf, type PaperId } from '../../life/papers.ts';
import { linesOf, NEEDS, PAPER, sleeves } from '../../life/papers/folder.ts';
import type { SimState } from '../../types.ts';
import type { Act, Counter } from '../counter.ts';
import { Calls, MOST_WRONG, PHRASES, SECONDS, type CallEvent } from './calls.ts';
import { keycap, office, stack } from './desk.ts';

/** Ways in which a signature is nearly his. */
const DRIFTS = [1, 2, 4, 8, 3, 5] as const;
const REPLIES: Partial<Record<CallEvent, readonly string[]>> = {
  right: ['Hm.', 'Yes. Next.', 'This one is even dry.', 'Good. Unfortunately.'], wrong: ['Is this a joke, or a paper?', 'No.', 'I can also read, you know.'],
  late: ['I have aged. Next.', 'My tea was hot when I asked.'], none: ['He does not have it. I write: he does not have it.'],
};

/** A paper with the wrong name on it answers nothing as long as there is a better one in the folder. */
function readable(state: SimState, by: readonly PaperId[]): readonly PaperId[] {
  const clean = by.filter(id => paperOf(state, id)?.flaw !== 'name');
  return clean.some(id => paperOf(state, id)) ? clean : by;
}

/** Counter B goes through the folder, and then through his handwriting. */
export class FileAct implements Act {
  private readonly calls: Calls;
  private readonly name: string;
  /** The three signatures at the end. */
  private readonly drifts: readonly number[];
  private choice = 1;
  private signed: boolean | null = null;
  private after = 0;

  constructor(private readonly table: Counter) {
    const { life } = table;
    const roll = life.day * 3 + papersOf(life).failed;
    this.calls = new Calls(NEEDS.map(({ id, by }, i) => ({ need: id, words: PHRASES[id][(roll + i) % PHRASES[id].length], answers: readable(life, by) })), sleeves(life));
    this.name = life.life.body.name;
    const wrong = [DRIFTS[roll % 6], DRIFTS[(roll + 2) % 6]];
    this.drifts = [wrong.slice(0, roll % 3), 0, wrong.slice(roll % 3)].flat();
  }

  private get edge(): number { return this.table.h - 151; }

  paint(): void {
    const { table, edge } = this;
    const back = office(table.w, table.h, edge);
    stack(back, 8, edge, 6);
    stack(back, table.w - 58, edge, 9);
    table.stick('back', back, 0, 0, 1);
    table.stick('tuteja', closeUp(OFFICIALS.tuteja, {}, '#e6e0cc'), table.w / 2 - 30, edge - 60, 4);
    if (this.calls.over) return this.forms();
    this.ask();
    this.show();
  }

  step(dt: number): void {
    const { table, calls } = this;
    if (this.signed !== null) {
      this.after += dt;
      if (this.after > 3.4 || (this.after > 0.7 && table.hit('go', 'space'))) table.end();
      return;
    }
    if (calls.over) return this.sign();
    if (table.hit('left')) this.flip(-1);
    if (table.hit('right')) this.flip(1);
    const events = table.hit('go', 'space') ? calls.slide() : table.hit('no', 'down') ? calls.shrug() : calls.step(dt);
    if (events.length) this.react(events);
    if (!calls.over) this.clock();
  }

  private flip(by: -1 | 1): void {
    this.calls.flip(by);
    this.table.sounds.cue('whoosh', { volume: 0.04, rate: 1.6 });
    this.show();
  }

  private react(events: readonly CallEvent[]): void {
    const { table, calls } = this;
    const [what] = events;
    const lines = REPLIES[what]!;
    table.sounds.cue(what === 'right' ? 'pop' : 'error', { volume: 0.07 });
    if (what === 'wrong') return table.say(lines[calls.wrong % lines.length], table.w / 2 - 16, this.edge - 44, 1.4);
    if (calls.over) return this.forms();
    this.ask();
    this.show();
  }

  private ask(): void {
    this.table.say(this.calls.now!.words, this.table.w / 2 - 16, this.edge - 44, SECONDS);
  }

  // --- Sleeves ---

  private sleeve(id: PaperId): Pix {
    const { life } = this.table;
    const paper = paintPaper(id, linesOf(life, id), figureOf(life), { damp: papersOf(life).damp, stain: paperOf(life, id)!.flaw === 'stain' });
    for (let i = 0; i < 40; i++) paper.rect(10 + i, 60 - i, 3, 1, '#ffffff', 0.16);
    return paper;
  }

  private show(): void {
    const { table, calls: { sleeves: all, sleeve } } = this;
    const [x, y] = [table.w / 2 - SHEET.w / 2, table.h - SHEET.h - 26];
    for (const name of ['prev', 'next', 'empty']) table.children.getByName(name)?.destroy();
    if (!all.length) return void table.stick('empty', emptySleeve(), x, y, 10);
    const { length } = all;
    if (length > 1) table.stick('next', this.sleeve(all[(sleeve + 1) % length]), x + 74, y + 10, 8).setAlpha(0.55);
    if (length > 2) table.stick('prev', this.sleeve(all[(sleeve + length - 1) % length]), x - 74, y + 10, 8).setAlpha(0.55);
    table.stick('now', this.sleeve(all[sleeve]), x, y, 10);
    table.stick('name', plate(PAPER[all[sleeve]].name), table.w / 2 - 70, y - 13, 12);
  }

  private clock(): void {
    const { calls } = this;
    this.table.tell({
      title: 'Counter B · The folder', stats: [['Paper', `${calls.at + 1}/${calls.asked.length}`]], hint: 'A D: turn the sleeves · E: slide it over · N: I do not have it',
      meters: [{ label: 'His patience', value: Math.round(calls.left / SECONDS * 24) / 24, tone: calls.left < 4 ? 'bad' : 'info' }],
    });
  }

  // --- Three signatures ---

  private forms(): void {
    const { table, edge } = this;
    for (const name of ['prev', 'next', 'now', 'name', 'empty']) table.children.getByName(name)?.destroy();
    const form = new Pix(120, 40);
    form.rect(0, 0, 120, 40, INK);
    form.rect(1, 1, 118, 38, '#f4efe0');
    form.text(6, 4, 'SIGNED IN THE FORM', '#8a7a62');
    table.stick('form', form, table.w / 2 - 60, edge + 6, 9);
    table.stick('mine', signature(this.name, 0), table.w / 2 - 38, edge + 17, 10);
    table.say('One of these is you. The others are your cousins. Which?', table.w / 2 - 16, edge - 44, 9);
    this.slips();
  }

  private slips(): void {
    const { table } = this;
    this.drifts.forEach((drift, i) => {
      const x = table.w / 2 - 132 + i * 90;
      const slip = new Pix(84, 34);
      slip.rect(0, 0, 84, 34, i === this.choice ? '#ffd24a' : INK);
      slip.rect(2, 2, 80, 30, '#ffffff');
      table.stick('slip' + i, slip, x, table.h - 66, 9);
      table.stick('sign' + i, signature(this.name, drift), x + 4, table.h - 62, 10);
    });
    table.stick('key', keycap('E', true), table.w / 2 - 132 + this.choice * 90 + 34, table.h - 82, 12);
    table.tell({ title: 'Counter B · Your own hand', hint: 'A D: choose · E: that is me' });
  }

  private sign(): void {
    const { table } = this;
    const by = Number(table.hit('right')) - Number(table.hit('left'));
    if (by) {
      this.choice = (this.choice + by + 3) % 3;
      this.slips();
    }
    if (!table.hit('go', 'space')) return;
    this.signed = this.drifts[this.choice] === 0;
    table.sounds.cue(this.signed ? 'stamp' : 'error', { volume: 0.12 });
    table.say(this.signed ? 'It is you. You were happier in this one.' : 'Then who is this? Never mind. I write: he is not sure.', table.w / 2 - 16, this.edge - 44, 5);
    table.tell({ title: 'Counter B · Your own hand', shout: this.signed ? 'That is me' : 'A cousin', tone: this.signed ? 'good' : 'bad', hint: 'E to go on' });
  }

  result(): ReturnType<Act['result']> {
    const { wrong, seconds, gaps } = this.calls;
    const slips = wrong + Number(this.signed === false);
    return { won: this.calls.over && slips < MOST_WRONG, score: Math.max(0, 5 - slips), extra: { wrong: slips, gaps, seconds: Math.round(seconds) } };
  }
}

function plate(words: string): Pix {
  const p = new Pix(140, 11);
  const wide = Math.min(140, words.length * 4 + 8);
  p.rect(70 - wide / 2, 0, wide, 11, INK);
  label(p, 70, 3, words.toUpperCase(), '#ffe9b8');
  return p;
}

function emptySleeve(): Pix {
  const p = new Pix(SHEET.w, SHEET.h);
  p.rect(0, 0, SHEET.w, SHEET.h, '#dfe8ea', 0.35);
  p.rect(0, 0, SHEET.w, 1, '#ffffff');
  label(p, SHEET.w / 2, 50, 'EMPTY', '#ffffff');
  return p;
}
