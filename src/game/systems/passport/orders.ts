import { COUNTRIES, holds, PAPERS, papersOf, shuffle, type Country, type PaperId } from '../../life/papers.ts';
import { askInWriting, complain, FACTS, reopen, type QuestionId } from '../../life/papers/complaints.ts';
import { askBank, askLeaveLetter, askMaa, expected } from '../../life/papers/folder.ts';
import { book, sendForm, thrownOut, WINDOW } from '../../life/papers/form.ts';
import { OFFICE_IDS, type OfficeId } from '../../life/papers/offices.ts';
import { setNight } from '../../life/papers/visas.ts';
import { advanceMinutes, formatClock } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';

const isPaper = (id: string): id is PaperId => (PAPERS as readonly string[]).includes(id);
const isCountry = (id: string): id is Country => (COUNTRIES as readonly string[]).includes(id);
const isOffice = (id: string): id is OfficeId => (OFFICE_IDS as readonly string[]).includes(id);

/** Everything that the Papers app can ask for. */
const ORDERS: Record<string, (world: World, args: string[]) => void> = {
  form: world => {
    world.apply(sendForm);
    if (papersOf(world.state).stage !== 'paid') return;
    world.audio.cue('level-up');
    world.toast('The form has gone through', { text: 'Nobody will believe it. Now an appointment: tomorrow’s fall out of the machine at six in the evening.', tone: 'gold', icon: 'papers-passport' });
  },
  try: world => world.apply(state => advanceMinutes(state, WINDOW.minutes)),
  book: (world, [day, minute]) => {
    world.apply(state => book(state, Number(day), Number(minute)));
    const { slot } = papersOf(world.state);
    if (slot?.day !== Number(day)) return;
    world.audio.cue('level-up');
    world.toast(`Day ${slot.day}, ${formatClock(slot.minute)}`, { text: 'At the Permit House, Delhi. With both ears and a folder. The Work app has a reason for such days.', tone: 'gold', icon: 'papers-token' });
  },
  maa: world => ask(world, 'certificate', askMaa, 'phone', 'Mum: “The school certificate? It is in the good drawer. I will send it with sweets, so that the post is careful.” Two days.'),
  bank: world => ask(world, 'passbook', askBank, 'message', holds(world.state, 'passbook') ? 'The bank is sorry about the name. It blames the keyboard. A new one tomorrow.' : 'Yamuna Bank will print and stamp a passbook. It is there tomorrow.'),
  leave: world => ask(world, 'leave', askLeaveLetter, 'message', 'Somebody will write that you have to come back. Tomorrow.'),
  move: (world, [id, by]) => {
    if (isPaper(id)) world.apply(state => shuffle(state, id, Number(by) < 0 ? -1 : 1));
  },
  night: (world, [country, night, stop]) => {
    if (isCountry(country)) world.apply(state => setNight(state, country, Number(night), Number(stop)));
  },
  complain: (world, [office, ...given]) => {
    if (!isOffice(office)) return;
    world.apply(state => complain(state, office, Object.fromEntries(FACTS.map((fact, i) => [fact, given[i]]))));
    world.audio.cue('whoosh');
    world.toast('Complaint sent', { text: 'It has a number, and the number has a stamp. An answer comes tomorrow. It will not be a good one.', icon: 'papers-complaint' });
  },
  reopen: (world, [office]) => {
    world.apply(state => reopen(state, office));
    world.toast('Opened again', { text: 'Now a question in writing. They have to answer it, by law, and they hate it.', icon: 'papers-complaint' });
  },
  question: (world, [office, id]) => world.apply(state => askInWriting(state, office, id as QuestionId)),
  expired: world => world.apply(thrownOut),
};

function ask(world: World, id: PaperId, change: (state: SimState) => SimState, sound: 'phone' | 'message', text: string): void {
  world.apply(change);
  if (expected(world.state, id) === null) return;
  world.audio.cue(sound);
  world.toast('Asked', { text, icon: 'papers-letter' });
}

/** `papers:book` with `4|600`: everything after the first word is split at the bars. */
export function order(world: World, action: string, arg = ''): boolean {
  const name = action.startsWith('papers:') ? action.slice(7) : '';
  if (!Object.hasOwn(ORDERS, name)) return false;
  ORDERS[name](world, arg.split('|'));
  return true;
}
