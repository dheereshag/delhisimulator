import type Phaser from 'phaser';
import { DESKS, EXIT, place, placeRect, ROOM } from '../../art/passport/plan.ts';
import { paintWorldwide } from '../../art/passport/worldwide.ts';
import { applyEffects } from '../../life/effects.ts';
import { COUNTRIES, doneToday, happened, issued, markToday, papersOf, patchPapers, remember, visaStatus, type Country } from '../../life/papers.ts';
import { applyFor, applyProblem, costOf, interview, MOST_WRONG, passed, refuse, requirements, SECONDS, VISAS, type Asked } from '../../life/papers/visas.ts';
import type { Rect } from '../../map.ts';
import { rupees } from '../../format.ts';
import { canvas } from '../../minigames/gym/picture.ts';
import { advanceMinutes, isSunday } from '../../simulation.ts';
import { Clutter } from '../garage/props.ts';
import { pass, perform, type Line } from '../office/script.ts';
import type { World } from '../world.ts';
import { Body, passerby, thing } from './people.ts';
import { POSE } from '../../art/landmarks/folk.ts';

export const LOUNGE_HOURS = { from: 570, to: 1080 } as const;
export const loungeOpen = (day: number, minute: number): boolean => !isSunday(day) && minute >= LOUNGE_HOURS.from && minute < LOUNGE_HOURS.to;

const EDGES: readonly Rect[] = [[0, 0, ROOM.w, ROOM.wall], [-16, 0, 20, ROOM.h], [ROOM.w - 4, 0, 20, ROOM.h], [0, ROOM.h - 14, ROOM.w, 24]];
const SOFAS = [{ x: 190, y: 232 }, { x: 330, y: 232 }] as const;
const BISCUITS = { x: 262, y: 236 } as const;
/** Things that nobody uses and that somebody dusts. */
const FOR_SHOW = [
  { id: 'w-plant', x: 94, y: 138 }, { id: 'w-plant', x: 644, y: 138 }, { id: 'w-plant', x: 146, y: 240 }, { id: 'w-globe', x: 536, y: 232 }, { id: 'w-plant', x: 620, y: 256 },
  { id: 'w-rope', x: 206, y: 172 }, { id: 'w-rope', x: 318, y: 172 }, { id: 'w-rope', x: 430, y: 172 }, { id: 'w-rope', x: 542, y: 172 },
] as const;
const NAMES: Record<Country, string> = { emirates: 'The Emirates desk', singapore: 'The Singapore desk', japan: 'The Japan desk', switzerland: 'The Swiss desk', britain: 'The British desk' };

/** What each of them says when he comes without a passport, and what they do with a wrong answer. */
const WITHOUT: Record<Country, string> = {
  emirates: 'No passport? No problem. Come back with one. Take a date for the road.',
  singapore: 'Please bring a passport. It is the first line of the first page.',
  japan: 'Your interest honours us. Your passport would, too.',
  switzerland: 'We cannot stamp a person.',
  britain: 'Ah. No passport. How awkward for us both. Lovely shirt, though.',
};
const REFUSED: Record<Country, string> = {
  emirates: 'The answers did not match the application.', singapore: 'Two answers were outside the permitted range.', japan: 'We were not able to follow the journey. We are very sorry to have been unable to.',
  switzerland: 'The intention to leave Switzerland could not be established. It was sought.', britain: 'On balance, and with regret, it was not felt that the balance had been regretted enough.',
};

interface Sitting { country: Country; day: number; asked: Asked[]; at: number; wrong: number; left: number }

/** Five desks on a carpet, all of them polite, and none of them in a hurry to say yes. */
export class Worldwide {
  private readonly clutter: Clutter;
  private readonly clerks: Record<Country, Body>;
  private readonly guests: Body[];
  private sitting: Sitting | null = null;
  private shown = -1;
  private closing: Phaser.Time.TimerEvent | null = null;

  constructor(private readonly world: World, private readonly out: () => void) {
    this.clutter = new Clutter(world);
    this.furnish();
    this.clerks = Object.fromEntries(COUNTRIES.map((id, i) => [id, new Body(world, `desk${i + 1}` as 'desk1', place({ x: DESKS[i].x, y: DESKS[i].y - 12 }))])) as Record<Country, Body>;
    this.guests = [{ x: 176, y: 0 }, { x: 344, y: 5 }].map(({ x }, i) => new Body(world, passerby(world.state.day + i * 3), place({ x, y: 229 }), place(SOFAS[0]).y + 0.5).pose(POSE.sit));
    this.spots();
    world.audio.bed('crowd', 0.02);
  }

  private furnish(): void {
    const { world, clutter } = this;
    const { x, y } = place({ x: 0, y: 0 });
    clutter.image(world.scene.add.image(x, y, canvas(world.scene, 'passport-worldwide', paintWorldwide())).setOrigin(0).setDepth(1));
    for (const at of DESKS) clutter.image(thing(world, 'w-desk', place(at)));
    for (const at of SOFAS) clutter.image(thing(world, 'w-sofa', place(at)));
    clutter.image(thing(world, 'w-biscuit', place(BISCUITS)));
    for (const { id, x: left, y: foot } of FOR_SHOW) clutter.image(thing(world, id, place({ x: left, y: foot })));
    const solid: Rect[] = [...EDGES, ...FOR_SHOW.map(({ id, x: left, y: foot }): Rect => [left - (id === 'w-rope' ? 21 : 8), foot - 6, id === 'w-rope' ? 42 : 16, 6]), ...DESKS.map((at): Rect => [at.x - 30, at.y - 22, 60, 22]), ...SOFAS.map((at): Rect => [at.x - 27, at.y - 12, 54, 12])];
    for (const rect of solid) clutter.wall(...placeRect(rect) as [number, number, number, number]);
  }

  private spots(): void {
    const { world, clutter } = this;
    clutter.spot({ id: 'lounge:out', at: place({ x: EXIT.x, y: EXIT.y - 4 }), radius: 20, prompt: 'Out', use: () => this.out() });
    clutter.spot({ id: 'lounge:biscuit', at: place({ x: BISCUITS.x, y: BISCUITS.y + 6 }), radius: 16, prompt: 'A biscuit', use: () => this.biscuit() });
    COUNTRIES.forEach((id, i) => clutter.spot({ id: `lounge:${id}`, at: place({ x: DESKS[i].x, y: DESKS[i].y + 10 }), radius: 20, prompt: NAMES[id], speaker: NAMES[id], use: () => this.desk(id) }));
    if (!happened(world.state, 'lounge')) {
      world.apply(state => remember(state, 'lounge'));
      world.speak('Carpet. Silence. A price list on the wall. Nobody mentioned tea, petrol or their children. I felt watched.', 5000);
    }
  }

  private biscuit(): void {
    const { world } = this;
    if (doneToday(world.state, 'biscuit')) return world.speak('One per visit, says a very small sign. It is the first rule in this whole story that I understand.', 3600);
    world.audio.cue('crunch');
    world.apply(state => applyEffects(markToday(state, 'biscuit'), { hp: 3, fun: 2 }));
    world.float('+3 HP', 'good');
  }

  // --- A desk ---

  private by(country: Country): NonNullable<Line['by']> {
    return { at: this.clerks[country], name: NAMES[country] };
  }

  private desk(country: Country): void {
    const { world } = this;
    const { state } = world;
    const by = this.by(country);
    const say = (words: string): void => world.shout(words, by.at, by.name, 4600);
    if (!issued(state)) return say(WITHOUT[country]);
    const status = visaStatus(state, country);
    if (status === 'waiting') return say(`We are reading it. It takes until day ${papersOf(state).visas[country]!.day}. We read every page, also the empty ones.`);
    if (status === 'granted') return say(`It is in your passport already, until day ${papersOf(state).visas[country]!.until}. Please use it. We like to be visited.`);
    const problem = applyProblem(state, country);
    const { needs, days, hello, fee } = VISAS[country];
    const talks = needs.includes('interview');
    world.menu({
      title: hello,
      options: [
        { id: 'apply', label: problem ? `Apply · ${problem}` : `${talks ? 'Sit down for the interview' : 'Hand it all over'} · ${rupees(costOf(country))} · ${days} ${days === 1 ? 'day' : 'days'}`, disabled: problem !== null, icon: 'papers-visa' },
        { id: 'ask', label: 'What do you need from me?', icon: 'papers-letter' },
        ...(talks ? [{ id: 'risk', label: `What if I fail? · the fee of ${rupees(fee)} stays here`, icon: 'cash' as const }] : []),
      ],
    }, id => id === 'apply' ? this.apply(country) : id === 'ask' ? this.list(country) : say('Then you get a letter with a reason, and three days to think about it. The reason is printed. Nobody here has written it.'), { from: { at: by.at, speaker: by.name } });
  }

  private list(country: Country): void {
    const { world } = this;
    const lines = requirements(world.state, country).map(({ label, met, note }) => `${met ? 'Here' : 'Missing'}: ${label}.${!met && note ? ` ${note}.` : ''}`);
    world.hud({ type: 'card', card: { title: VISAS[country].name, kicker: VISAS[country].manner, icon: 'papers-visa', button: 'I see', lines: [...lines, `Fee ${rupees(costOf(country))}. The nights are planned in the Papers app.`] } });
  }

  private apply(country: Country): void {
    if (VISAS[country].needs.includes('interview')) return this.sitDown(country);
    this.accept(country);
  }

  private accept(country: Country): void {
    const { world } = this;
    pass(world, state => applyFor(advanceMinutes(state, 30), country), () => {
      world.audio.play('cash');
      perform(world, [{ text: VISAS[country].yes, by: this.by(country) }], () =>
        world.toast('The passport stays here', { text: `Back on day ${papersOf(world.state).visas[country]?.day}, with something new in it. Until then you are a person without one.`, icon: 'papers-visa' }));
    });
  }

  // --- The interview ---

  private sitDown(country: Country): void {
    const { world } = this;
    perform(world, [{ text: country === 'britain' ? 'A few questions, if that is quite all right. You have eight seconds for each. So sorry.' : 'We ask, you answer. Eight seconds are enough for the truth.', by: this.by(country) }], () => {
      const begun = papersOf(world.state).sitting;
      const { day, at, wrong } = begun?.country === country ? begun : { day: world.state.day, at: 0, wrong: 0 };
      this.sitting = { country, day, asked: interview({ ...world.state, day }, country), at, wrong, left: SECONDS };
      this.ask();
    });
  }

  /** Escape is an answer too. If it were not, it would open the settings and stop the clock. */
  private ask(): void {
    const { world, sitting } = this;
    if (!sitting) return;
    const { asked, at, country } = sitting;
    const question = asked[at];
    if (!question) return this.decide(sitting);
    sitting.left = SECONDS;
    const by = this.by(country);
    world.menu({ title: question.text, options: question.options.map((label, i) => ({ id: String(i), label, icon: 'next' })) }, id => this.answer(question.right.includes(Number(id))), { cancel: 'Say nothing', onCancel: () => this.answer(false), from: { at: by.at, speaker: by.name } });
  }

  private answer(right: boolean): void {
    const { sitting, world } = this;
    if (!sitting) return;
    if (!right) sitting.wrong++;
    world.audio.cue(right ? 'tick' : 'error', { volume: 0.08 });
    sitting.at++;
    const { country, day, at, wrong } = sitting;
    world.apply(state => patchPapers(state, { sitting: { country, day, at, wrong } }));
    this.ask();
  }

  private decide({ country, wrong }: Sitting): void {
    const { world } = this;
    this.sitting = null;
    world.track('papers-interview', null);
    world.apply(state => patchPapers(state, { sitting: null }));
    if (passed(wrong)) return this.accept(country);
    world.apply(state => refuse(state, country, REFUSED[country]));
    world.audio.cue('stamp');
    world.hud({ type: 'card', card: { title: 'Refused', kicker: VISAS[country].name, icon: 'papers-visa', tone: 'bad', button: 'Fold it twice', lines: [`“${REFUSED[country]}”`, `The fee of ${rupees(VISAS[country].fee)} stays there. You may try again in three days.`, 'The plan you made yourself is in the Papers app. It helps to have read it.'] } });
  }

  update(dt: number): void {
    const { world, sitting } = this;
    if (!sitting) return this.close();
    // The clock only runs while a question is on the table.
    if (!world.state.menu) return;
    sitting.left -= dt;
    this.count(sitting);
    if (sitting.left <= 0) this.silence();
  }

  /** The question is taken back. After the last one no other menu would take its place. */
  private silence(): void {
    this.world.apply(state => ({ ...state, menu: null }));
    this.answer(false);
  }

  /** The bar moves four times a second, which is often enough to be nervous. */
  private count(sitting: Sitting): void {
    const shown = sitting.at * 100 + Math.ceil(sitting.left * 4);
    if (shown === this.shown) return;
    this.shown = shown;
    this.world.track('papers-interview', { title: `Question ${sitting.at + 1} of ${sitting.asked.length}`, detail: `Wrong so far: ${sitting.wrong}. More than ${MOST_WRONG} is too many`, progress: Math.max(0, sitting.left / SECONDS), tone: sitting.left < 3 ? 'bad' : 'info', icon: 'papers-visa', order: 0 });
  }

  private close(): void {
    const { world } = this;
    if (this.closing || !world.free || loungeOpen(world.state.day, world.state.minuteOfDay)) return;
    world.shout('We close at six. It has been a pleasure. It is always a pleasure.', this.clerks.britain, NAMES.britain, 3000);
    world.occupy(true);
    this.closing = world.scene.time.delayedCall(1800, () => this.out());
  }

  destroy(): void {
    if (this.closing) this.world.occupy(false);
    this.closing?.remove();
    this.world.track('papers-interview', null);
    this.world.audio.bed('crowd', 0);
    for (const one of [...Object.values(this.clerks), ...this.guests]) one.destroy();
    this.clutter.clear();
  }
}
