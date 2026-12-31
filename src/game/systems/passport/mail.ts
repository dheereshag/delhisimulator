import { place } from '../../art/gali/plan.ts';
import { AT } from '../../art/passport/plan.ts';
import { dampen, happened, papersOf, patchPapers, remember, type Complaint, type Country, type PaperId } from '../../life/papers.ts';
import { meetingAt, nextMorning, summoned } from '../../life/papers/complaints.ts';
import { clash, deliver, missing, NEEDS, PAPER } from '../../life/papers/folder.ts';
import { OFFICE_IDS, type OfficeId } from '../../life/papers/offices.ts';
import { asleep, expect, overnight, SLEEPS } from '../../life/papers/police.ts';
import { WINDOW, windowOpen } from '../../life/papers/form.ts';
import { countNight, VISAS, visasReady } from '../../life/papers/visas.ts';
import { forgetSlot, slotGone } from '../../life/papers/visit.ts';
import { unlocked } from '../../life/quests/arrivals.ts';
import { message } from '../../life/social.ts';
import { overheadAt } from '../../places.ts';
import { formatClock } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { raining } from '../../weather.ts';
import type { Point, World } from '../world.ts';

type Toast = readonly [title: string, text: string, tone: 'good' | 'bad' | 'info' | 'gold'];

/** The day on which Mum has had the idea. */
const IDEA = 3;
/** Seconds of rain on an open folder until one can see it. */
const SOAK = 22;

const ARRIVED: Partial<Record<PaperId, Toast>> = {
  certificate: ['Post from Mum', 'The school certificate, wrapped round a box of sweets. There is one round stain on it. She calls it a blessing.', 'good'],
  birth: ['The birth certificate has come', 'From the records window. The key was found. It had never been lost.', 'good'],
  passbook: ['The bank has stamped a passbook', 'It proves the address. Read the name on it before somebody else does.', 'info'],
  leave: ['A letter that wants you back', '“Aman may go. Aman will return.” An embassy likes to hear both.', 'good'],
};

const MEETING: Record<OfficeId, Point> = {
  'permit:records': AT.records, 'permit:tout': AT.tout, 'permit:copies': AT.copies, 'permit:b': AT.gate, 'permit:corridor': AT.gate, 'police:visit': AT.cell, 'police:records': AT.cell,
};

/** What the night has done to a complaint, in the voice of an office. */
const STEPS: Partial<Record<Complaint['step'], (counter: string) => Toast>> = {
  resolved: counter => ['Your complaint is resolved', `“${counter}: the matter has been looked at. It was there.” Nothing has changed. It can be opened again in the Papers app.`, 'bad'],
  returned: () => ['Your complaint was returned', 'Too much of it was wrong: who, where, when, or the number. It can be written again, better.', 'bad'],
  moved: counter => ['A chair was heard moving', `“Kindly visit ${counter} at your convenience.” They have never used that word before.`, 'gold'],
};

/** What comes with the morning, and what the edge of the screen says about it. */
export class Mail {
  private wet = 0;

  constructor(private readonly world: World) {
    this.remind();
  }

  time(before: SimState): void {
    if (this.world.state.day !== before.day) this.morning();
    this.missedSlot();
    this.evening(before);
    this.remind();
  }

  /** Six o'clock, for whoever has forgotten that he is waiting for it. */
  private evening(before: SimState): void {
    const { state } = this.world;
    if (state.brokenPhone || papersOf(state).stage !== 'paid' || !windowOpen(state.minuteOfDay) || (before.day === state.day && windowOpen(before.minuteOfDay))) return;
    this.world.audio.cue('message');
    this.toast(['The machine gives out appointments', 'In the Papers app, until seven. Each one lives for about a second.', 'info'], 'papers-token');
  }

  // --- Overnight ---

  private morning(): void {
    const { world } = this;
    const { state: folder, arrived } = deliver(countNight(world.state));
    const { state: argued, news } = nextMorning(expect(overnight(folder)));
    const { state, ready } = visasReady(argued);
    const before = papersOf(world.state).stage;
    world.apply(() => this.idea(state));
    for (const id of arrived) this.toast(ARRIVED[id] ?? [PAPER[id].name, PAPER[id].note, 'good']);
    for (const { office, step } of news) this.toast(STEPS[step]!(meetingAt(office)), 'papers-complaint');
    for (const country of ready) this.visa(country);
    if (before === 'reported' && papersOf(state).stage === 'printing') this.toast(['The file woke up by itself', 'Four days. It is at the printing machine now, and then the postman has it.', 'good'], 'papers-folder');
    if (before === 'printing' && papersOf(state).stage === 'posted') this.toast(['It is with the postman', 'He comes between eleven and one, and he needs a signature. Somebody has to be at the gate.', 'gold'], 'mail');
  }

  private idea(state: SimState): SimState {
    if (state.day < IDEA || !unlocked(state, 'papers') || papersOf(state).stage !== 'none' || happened(state, 'idea')) return state;
    this.world.toast('Mum has had an idea', { text: 'Savitri’s son has a passport. The Papers app on the phone knows how to get one. More or less.', tone: 'info', icon: 'papers-passport' });
    return message(remember(state, 'idea'), 'Mum', 'Savitri’s son has a passport now. He does not go anywhere, he only shows it. You should have one. You would go somewhere.');
  }

  private visa(country: Country): void {
    this.toast([`${VISAS[country].name}: yes`, `The passport is back, with a visa until day ${papersOf(this.world.state).visas[country]!.until}. You read it twice, standing up.`, 'gold'], 'papers-visa');
    this.world.audio.cue('level-up');
  }

  private toast([title, text, tone]: Toast, icon = 'papers-letter'): void {
    this.world.toast(title, { text, tone, icon });
  }

  // --- During the day ---

  private missedSlot(): void {
    const { world } = this;
    const { state } = world;
    const { slot, stage, visit } = papersOf(state);
    // Whoever is inside already, or was, is not late any more.
    if (stage !== 'booked' || !slot || !(state.day > slot.day || (slotGone(state) && visit?.day !== state.day))) return;
    world.apply(forgetSlot);
    this.toast(['The appointment went ahead without you', 'They called the name, and nobody was it. The fee stays paid. New ones fall out of the Papers app at six in the evening.', 'bad'], 'papers-token');
  }

  /** On the day itself the folder is under his arm, and so is the weather. */
  update(dt: number): void {
    const { world } = this;
    const { state, player } = world;
    const { slot, stage, folder, order, visit } = papersOf(state);
    if (folder || state.life.comfort.umbrella > 0 || stage !== 'booked' || slot?.day !== state.day || visit?.day === state.day || !order.length || !world.free) return;
    if (!raining(state.day, state.minuteOfDay) || overheadAt(player.x, player.y) !== 'sky' || ['room', 'corridor', 'office'].includes(state.zone)) return;
    if ((this.wet += dt) < SOAK) return;
    this.wet = 0;
    const copies = !!papersOf(state).papers.copies;
    world.apply(dampen);
    world.audio.cue('splash');
    this.toast(!copies || papersOf(world.state).papers.copies ? ['The papers are getting wet', 'A plastic folder costs thirty rupees at the kiosk by the Permit House.', 'bad'] : ['The photocopies are soup', 'Three rupees a page, and they behaved like it. Always Right can make new ones.', 'bad'], 'papers-folder');
  }

  // --- The list at the edge of the screen ---

  remind(): void {
    const { world } = this;
    const { state } = world;
    const office = OFFICE_IDS.find(id => summoned(state, id));
    world.track('papers-heard', office ? { title: 'They ask you to come in', detail: meetingAt(office), icon: 'papers-complaint', tone: 'gold', order: 9, target: MEETING[office] } : null);
    world.track('papers', this.errand(state));
  }

  private errand(state: SimState): Parameters<World['track']>[1] {
    const { stage, slot, due, visit } = papersOf(state);
    // Inside, the token says all there is to say.
    if (visit?.day === state.day) return null;
    const gaps = missing(state);
    const has = NEEDS.length - gaps.length;
    const folder = clash(state) ? 'One name is spelt wrong' : gaps.length ? `Folder ${has}/${NEEDS.length}` : 'Folder complete';
    const base = { icon: 'papers-passport', order: 13, tone: 'info' as const };
    if (stage === 'paid') return { ...base, title: 'Passport appointment', detail: windowOpen(state.minuteOfDay) ? 'The Papers app gives them out now' : `At ${formatClock(WINDOW.from)} · ${folder}`, progress: has / NEEDS.length };
    if (stage === 'booked' && slot) return { ...base, title: 'The Permit House', detail: `${slot.day === state.day ? 'Today' : `Day ${slot.day}`}, ${formatClock(slot.minute)} · ${folder}`, progress: has / NEEDS.length, order: slot.day === state.day ? 1 : 13, target: AT.gate };
    if (stage === 'granted' && state.day < due) return { ...base, title: `Constable, day ${due}`, detail: 'Be at home. Leave helps', target: place({ x: 138, y: 168 }) };
    if (stage === 'reported') return { ...base, title: asleep(state) ? 'The file is asleep' : 'The file has arrived', detail: asleep(state) ? `Verification cell, or day ${due + SLEEPS}` : 'The cell opens it tomorrow', target: AT.cell };
    if (stage === 'printing') return { ...base, title: 'Passport in print', detail: `Until day ${due}` };
    return null;
  }

  destroy(): void {
    for (const id of ['papers', 'papers-heard']) this.world.track(id, null);
  }
}

/** Whichever of the two rooms he is in, for a saved game. */
export const inRoom = (state: SimState, room: 'hall' | 'worldwide'): SimState => patchPapers(state, { room });
