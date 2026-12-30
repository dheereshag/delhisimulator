import { closeUp } from '../../art/passport/documents.ts';
import { OFFICIALS } from '../../art/passport/faces.ts';
import { INK } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';
import { FILE_NUMBER } from '../../life/papers.ts';
import type { Act, Counter } from '../counter.ts';
import { office, stack } from './desk.ts';
import { FILES, Heap, HIS, type HeapEvent } from './heap.ts';

const [WIDE, THICK] = [118, 11];
const COLORS = ['#c9a76a', '#d8bd88', '#b58f52', '#cf8f7a', '#a9b08a'] as const;
const FELL = ['Now it is at the top. Technically.', 'They have been wanting to do that since 2009.', 'Pick up the ones that are looking at you.'] as const;

function folder(i: number, his: boolean): Pix {
  const p = new Pix(WIDE, THICK + 2);
  p.rect(0, 0, WIDE, THICK + 2, INK);
  p.rect(1, 1, WIDE - 2, THICK, his ? '#f0e4c0' : COLORS[i % COLORS.length]);
  p.rect(1, 1, WIDE - 2, 1, '#ffffff', 0.4);
  for (let y = 4; y < THICK; y += 3) p.rect(2, y, WIDE - 4, 1, '#ffffff', 0.18);
  p.rect(18 + (i * 23) % 60, 1, 4, THICK, '#a8322b');
  if (his) p.text(74, 4, FILE_NUMBER, '#a8322b');
  return p;
}

/** The verification cell, where a file is not lost as long as nobody looks for it. */
export class HeapAct implements Act {
  private readonly heap = new Heap(Math.random);
  private after = 0;

  constructor(private readonly table: Counter) {}

  private get floor(): number { return this.table.h - 44; }

  paint(): void {
    const { table, floor } = this;
    const back = office(table.w, table.h, floor);
    stack(back, 4, floor, 17, 50);
    stack(back, 60, floor, 9, 40);
    stack(back, table.w - 60, floor, 22, 52);
    table.stick('back', back, 0, 0, 1);
    table.stick('yadunath', closeUp(OFFICIALS.yadunath, { yaw: -0.4 }, '#c9b27a'), table.w - 174, floor - 118, 3, 2);
    for (let i = 0; i < FILES; i++) table.stick('file' + i, folder(i, i === HIS), 0, 0, 10 + i);
    table.say('Yours is under the ones that are on it.', table.w - 134, floor - 104, 3);
    this.show();
  }

  step(dt: number): void {
    const { table, heap } = this;
    if (heap.out) {
      this.after += dt;
      if (this.after > 5 || (this.after > 0.8 && table.hit('go', 'space'))) table.end();
      return;
    }
    for (const event of heap.step(dt, table.axis('left', 'right'), table.held.has('go') || table.held.has('space'))) this.react(event);
    this.show();
  }

  private react(event: HeapEvent): void {
    const { table, heap, floor } = this;
    if (event === 'creak') return table.sounds.cue('crunch', { volume: 0.04, rate: 0.6 });
    if (event === 'fell') {
      table.sounds.cue('crash', { volume: 0.12 });
      table.cameras.main.shake(260, 0.006);
      return table.say(FELL[(heap.falls - 1) % FELL.length], table.w - 134, floor - 104, 3);
    }
    table.sounds.cue('level-up', { volume: 0.1 });
    table.say(heap.falls ? 'There it is. I would not have found it either.' : 'It did not fall. I have to sit down. I am sitting. I have to sit down more.', table.w - 134, floor - 104, 5);
    table.tell({ title: 'The heap', shout: 'Out', tone: 'gold', hint: 'E to go on' });
  }

  /** Each folder follows the lean of the one below it, a little more than that. */
  private show(): void {
    const { table, heap, floor } = this;
    const left = table.w / 2 - WIDE / 2 - 20;
    const fallen = heap.pause > 0;
    for (let i = 0; i < FILES; i++) {
      const image = table.children.getByName('file' + i) as Phaser.GameObjects.Image;
      const lean = heap.lean * i * i * 0.42;
      const out = i === HIS ? -heap.pull * 84 : 0;
      image.setPosition(Math.round(left + lean + out + (fallen ? ((i * 47) % 160 - 80) * Math.min(1, heap.pause) : 0)), Math.round(floor - (i + 1) * THICK + (fallen ? i * THICK * 0.7 * Math.min(1, heap.pause) : 0)));
    }
    if (heap.out) return;
    table.tell({
      title: 'The heap', stats: [['Fallen', String(heap.falls)]], hint: 'Hold E: pull · A D: lean against it. Let go when it sways',
      meters: [{ label: 'Out', value: Math.round(heap.pull * 25) / 25, tone: 'gold' }, { label: 'Sway', value: Math.round(Math.abs(heap.lean) * 20) / 20, tone: Math.abs(heap.lean) > 0.55 ? 'bad' : 'good' }],
    });
  }

  result(): ReturnType<Act['result']> {
    const { out, falls, pull } = this.heap;
    return { won: out, score: Math.round(pull * 100), extra: { falls } };
  }
}
