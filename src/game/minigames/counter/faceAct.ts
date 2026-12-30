import { closeUp } from '../../art/passport/documents.ts';
import { OFFICIALS, type OfficialId } from '../../art/passport/faces.ts';
import { INK } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';
import { figureOf } from '../../life/body.ts';
import { mastery } from '../../life/skills.ts';
import type { Act, Counter } from '../counter.ts';
import { keycap, office, stack } from './desk.ts';
import { Level, NEEDED, window, type LevelEvent } from './level.ts';

const SAID = ['Please write that on the file, sir.', 'On the file, sir. With the date.', 'And your name under it, please.'] as const;
const BLURTED = ['So. Do you follow cricket?', 'Is that a new fan?', 'My cousin also has a chair.', 'I had soup.'] as const;
const EARLY = 'Please wr... sorry. You were saying nothing.';
const SIGHS = ['Haaah.', 'Hmmm. Well.', 'What a day.', 'Hff.'] as const;
const SHIRT: Record<OfficialId, string> = { tuteja: '#e6e0cc', dahiya: '#c9b27a', vohra: '#9cb37a', yadunath: '#c9b27a' };

/** A spirit level for people. */
function tube(tilt: number, wide: number): Pix {
  const p = new Pix(wide, 24);
  p.rect(0, 0, wide, 24, INK);
  p.rect(1, 1, wide - 2, 22, '#c9973f');
  p.rect(1, 1, wide - 2, 2, '#ecc878');
  p.rect(12, 6, wide - 24, 12, INK);
  p.rect(13, 7, wide - 26, 10, '#a9d46a');
  p.rect(13, 7, wide - 26, 3, '#cdeb94');
  const middle = wide / 2;
  p.rect(middle - 24, 7, 48, 10, '#7fc05a');
  for (const dx of [-24, 23]) p.rect(middle + dx, 6, 1, 12, INK);
  const x = middle + tilt * (wide / 2 - 26);
  p.oval(x, 12, 11, 4, '#f4ffd8');
  p.oval(x - 3, 10, 5, 1, '#ffffff');
  return p;
}

/** Aman and an official say nothing at each other until one of them has to work. */
export class FaceAct implements Act {
  private readonly level: Level;
  private readonly who: OfficialId;
  private seen = '';
  private nod = 0;
  private spoke = 0;
  private after = 0;

  constructor(private readonly table: Counter) {
    this.level = new Level(Math.random, window(mastery(table.life, 'smarts')));
    this.who = table.setup.who as OfficialId;
  }

  private get edge(): number { return this.table.h - 64; }

  paint(): void {
    const { table, edge } = this;
    this.seen = '';
    const back = office(table.w, table.h, edge);
    stack(back, 6, edge, 7);
    stack(back, table.w - 50, edge, 11);
    table.stick('back', back, 0, 0, 1);
    this.show();
  }

  step(dt: number): void {
    const { table, level } = this;
    if (level.over) {
      this.after += dt;
      if (this.after > 4 || (this.after > 0.7 && table.hit('go', 'space'))) table.end();
      return;
    }
    this.nod = Math.max(0, this.nod - dt);
    this.spoke = Math.max(0, this.spoke - dt);
    for (const event of level.step(dt, table.axis('left', 'right'), table.hit('go', 'space'))) this.react(event);
    this.show();
  }

  private react(event: LevelEvent): void {
    const { table, level } = this;
    const [his, mine] = [table.w / 2 + 74, table.w / 2 - 84];
    const top = this.edge - 92;
    if (event === 'sigh') {
      this.nod = 0.9;
      table.sounds.cue('whoosh', { volume: 0.08, rate: 0.6 });
      table.say(SIGHS[(level.clean + level.slips) % SIGHS.length], his, top, 1.1);
    } else if (event === 'said') {
      this.spoke = 1;
      table.sounds.cue('pop', { volume: 0.12 });
      table.say(SAID[level.clean - 1], mine, top, 2);
    } else if (event === 'early' || event === 'blurted') {
      this.spoke = 1;
      table.sounds.cue('error', { volume: 0.06 });
      table.cameras.main.shake(120, 0.002);
      table.say(event === 'early' ? EARLY : BLURTED[level.slips % BLURTED.length], mine, top, 2);
    } else if (event === 'over') this.close();
  }

  private close(): void {
    const { table, level } = this;
    const won = level.clean >= NEEDED;
    table.sounds.cue('stamp', { volume: 0.25 });
    table.cameras.main.shake(160, 0.004);
    table.say(won ? 'Fine. Fine! It is in order. It was always in order.' : 'You talk more than my brother-in-law. Take it and go.', table.w / 2 + 74, this.edge - 92, 5);
    table.tell({ title: 'Straight face', shout: won ? 'He blinked' : 'He is sorry for you', tone: won ? 'gold' : 'info', hint: 'E to go on' });
  }

  private show(): void {
    const { table, level, edge } = this;
    const mouth = this.spoke > 0 ? 'open' as const : Math.abs(level.tilt) > 0.6 ? 'grit' as const : 'shut' as const;
    const blink = Math.floor(level.time * 2.3) % 9 === 0;
    const flush = Math.round(level.flush * 4) / 4;
    const nod = this.nod > 0 ? 2 : 0;
    const seen = [mouth, blink, flush, nod, Math.round(level.tilt * 6)].join();
    if (seen !== this.seen) {
      this.seen = seen;
      table.stick('me', closeUp(figureOf(table.life), { yaw: 0.65, mouth, flush, nod: Math.round(level.tilt) }, '#5f7f9a'), table.w / 2 - 156, edge - 118, 5, 2);
      table.stick('him', closeUp(OFFICIALS[this.who], { yaw: -0.52, nod, blink, mouth: nod ? 'open' : 'shut' }, SHIRT[this.who]), table.w / 2 + 36, edge - 118, 5, 2);
    }
    const wide = Math.min(280, table.w - 40);
    table.stick('tube', tube(level.tilt, wide), table.w / 2 - wide / 2, edge + 12, 8);
    table.stick('key', keycap('E', level.open > 0), table.w / 2 - 7, edge - 22, 9, level.open > 0 ? 2 : 1);
    table.tell({
      title: 'Straight face', stats: [['Said it', `${level.clean}/${NEEDED}`], ['Slips', String(level.slips)]],
      hint: 'A D: hold the bubble in the middle · E only when he sighs',
    });
  }

  result(): ReturnType<Act['result']> {
    const { clean, slips } = this.level;
    return { won: clean >= NEEDED, score: clean, extra: { slips } };
  }
}
