import { METER, PLACES } from '../../art/country/acres.ts';
import { HOLES, place, SPOTS, STRIP } from '../../art/country/plan.ts';
import type { IconId } from '../../art/icons.ts';
import { rupees } from '../../format.ts';
import { CROP_IDS, didToday, everDid, FARM_ASSET, farmOf, mine, stripOf, workable } from '../../life/farm.ts';
import { canSow, CROPS, inStore, phaseOf, ripeOn } from '../../life/farm/crops.ts';
import { penalty, visitor } from '../../life/farm/hook.ts';
import { owing, powerOf } from '../../life/farm/power.ts';
import { feel, thirsty } from '../../life/farm/soil.ts';
import { nextStage, WEDDING, weddingAsked } from '../../life/farm/house.ts';
import { holding } from '../../life/loans.ts';
import { accountantAt, auctioned, PLOT_PRICE, plotStep, readyForOffer, type PlotStep } from '../../life/farm/plot.ts';
import { caseOf, daysOnStep, daysToWait, enough, hushed, openingDue, PHOTOS, roadStep, VOTES, type RoadStep } from '../../life/farm/road.ts';
import { ringOpen } from '../../life/farm/market.ts';
import { formatClock } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { Point } from '../world.ts';
import { postOf, villager, type Who } from './cast.ts';

/** One thing that wants doing out there, and where. */
export interface Todo { title: string; detail: string; icon: IconId; at?: Point }
type Entry = (state: SimState) => Todo | null;

const days = (n: number): string => n <= 1 ? 'tomorrow' : `in ${n} days`;

/** Where somebody is, or when they will be there again. */
function whereabouts(state: SimState, who: Who): Pick<Todo, 'detail' | 'at'> {
  const post = postOf(state, who);
  const { name, posts } = villager(who);
  if (post) return { detail: `${name} is there now`, at: post };
  const today = posts.filter(({ when }) => when?.(state) ?? true);
  const next = today.find(({ from }) => from > state.minuteOfDay);
  if (next) return { detail: `${name}, from ${formatClock(next.from)}`, at: next };
  const [{ from, x, y }] = posts;
  return { detail: who === 'rathi' ? `${name}, on weekdays from 10` : `${name}, tomorrow from ${formatClock(from)}`, at: { x, y } };
}
const see = (who: Who, title: string, icon: IconId): Entry => state => ({ title, icon, ...whereabouts(state, who) });
const wait = (title: string, detail: (state: SimState) => string, icon: IconId = 'petition'): Entry => state => ({ title, detail: detail(state), icon });

function photographs(state: SimState): Todo {
  const { photos } = caseOf(state);
  const next = HOLES.find(({ id }) => !photos.includes(id));
  return { title: 'Photograph the holes', detail: next ? `${photos.length} of ${PHOTOS}. Next: ${next.name}` : 'All of them', icon: 'camera', at: next };
}

const ROAD: Record<RoadStep, Entry> = {
  unasked: see('munni', 'Meet the hole counter', 'camera'),
  holes: photographs,
  board: state => everDid(state, 'told-board') ? { title: 'Move the fuel cakes', detail: 'Next to the bus shelter', icon: 'petition', at: { x: 1270, y: 626 } } : see('munni', 'Show Munni the pictures', 'camera')(state),
  book: state => {
    const { answerOn } = caseOf(state);
    if (answerOn > state.day) return { title: 'Wait for the clerk', detail: `An answer is due ${days(answerOn - state.day)}`, icon: 'petition' };
    return see('rathi', answerOn ? 'Collect the road’s book' : 'Ask for the road’s book', 'petition')(state);
  },
  petition: state => enough(state) ? see('bimla', 'Hand in the petition', 'petition')(state) : { title: 'Collect signatures', detail: `${caseOf(state).signed.length} of ${VOTES}, in both villages`, icon: 'petition' },
  wait: wait('The petition is in', state => `Something will happen ${days(daysToWait(state, 'tar'))}`),
  tar: see('munni', 'There is tar on the road', 'buffalo'),
  tape: see('rathi', 'Measure the road', 'petition'),
  digging: wait('Real gravel', state => `The roller comes ${days(4 - daysOnStep(state))}`, 'stone'),
  roller: see('suresh', 'Drive the roller', 'tractor'),
  opening: state => openingDue(state) ? see('bimla', 'Open the road', 'farm')(state) : { title: 'The road is cooling', detail: 'Bimla opens it tomorrow', icon: 'stone' },
  open: () => null,
};

function accountant(state: SimState): Todo {
  const now = accountantAt(state);
  return { title: 'Find the accountant', detail: now ? 'He is out there now' : 'Canal on Tue, well on Thu, big tree on Fri', icon: 'petition', at: now ? postOf(state, 'jagdish') ?? undefined : undefined };
}

/** Three evenings of chairs, lights and salt, and then the one they are for. */
function wedding(state: SimState): Todo | null {
  const { wedding: step } = farmOf(state).house;
  if (!weddingAsked(state) || step > WEDDING.ready) return null;
  if (didToday(state, 'prepared')) return { title: 'The wedding', detail: step < WEDDING.ready ? 'Salma has more for you tomorrow' : 'Tomorrow, at your farm, after 5 PM', icon: 'bulbs' };
  return step < WEDDING.ready ? see('salma', 'Prepare the wedding', 'bulbs')(state) : { title: 'The wedding', detail: 'At your farm, between 5 and 10 PM', icon: 'bulbs', at: SPOTS.fire };
}

function house(state: SimState): Todo | null {
  if (holding(state, FARM_ASSET) === 'seized') return { title: 'A lock on the farm gate', detail: 'The Bank app says what opens it', icon: 'cash', at: SPOTS.gate };
  if (auctioned(state)) return see('dharampal', 'Ask who has the farm now', 'farm')(state);
  const { work } = farmOf(state).house;
  const next = nextStage(state);
  if (work) return { title: 'They are building', detail: `Ready ${days(work.readyOn - state.day)}`, icon: 'brick', at: { x: 266, y: 760 } };
  return next && mine(state) ? { title: next.name, detail: `${rupees(next.price)}, from Meena at the kiln`, icon: 'brick', at: SPOTS.kiln } : wedding(state);
}

const PLOT: Record<PlotStep, Entry> = {
  stranger: see('dharampal', 'Ask about the empty field', 'farm'),
  tenant: state => readyForOffer(state) ? see('dharampal', 'See what Dharampal wants', 'farm')(state) : null,
  offered: see('dharampal', 'Ask for the papers', 'petition'),
  papers: wait('Compare the three papers', () => 'In the Farm app'),
  accountant,
  stone: () => ({ title: 'Look at the stone', detail: 'By Kamla’s onions', icon: 'stone', at: { x: 502, y: 798 } }),
  register: see('dharampal', `Buy the field · ${rupees(PLOT_PRICE)}`, 'farm'),
  owner: house,
};

/** A notice, or a bill that will not wait much longer. */
function meter(state: SimState): Todo | null {
  if (visitor(state)?.notice) return { title: 'A notice on the meter pole', detail: rupees(penalty(state)), icon: 'farm-jeep', at: METER };
  const { bill, cut } = powerOf(state);
  if (!bill || (!cut && bill.dueOn - state.day > 2)) return null;
  return { title: cut ? 'The farm line is cut' : 'The farm’s power bill', detail: `${rupees(owing(state))}, at the pole or in the Farm app`, icon: 'farm-meter', at: METER };
}

/** What the strips are asking for, most urgent first. */
function chores(state: SimState): Todo[] {
  const strips = workable(state);
  const todos = strips.map((i): Todo | null => {
    const strip = stripOf(state, i);
    const at = { x: PLACES[i].x + STRIP.w - 8, y: PLACES[i].y + 24 };
    const phase = phaseOf(strip, state.day);
    const name = strip.crop ? CROPS[strip.crop].name : '';
    if (phase === 'ripe' || phase === 'over') return { title: `${name}, ready to cut`, detail: phase === 'over' ? 'It has waited long enough' : `It waits until day ${ripeOn(strip) + CROPS[strip.crop!].waits}`, icon: strip.crop!, at };
    if (thirsty(state, i)) return { title: `Water the ${name.toLowerCase()}`, detail: feel(state, i) === 'dry' ? 'It is already drooping' : 'Today', icon: strip.crop!, at };
    if (feel(state, i) === 'soaked') return { title: `${name} stands in water`, detail: 'Let some out', icon: strip.crop!, at };
    if (phase === 'ploughed') return CROP_IDS.some(id => canSow(state.day, id)) ? { title: 'Sow the strip', detail: 'Before the furrows close', icon: 'farm', at } : null;
    return phase === 'bare' ? { title: 'Plough a strip', detail: 'Queenie is by the gate', icon: 'tractor', at } : null;
  });
  todos.unshift(meter(state));
  const sacks = inStore(state);
  if (sacks && strips.length) todos.unshift({ title: 'Sacks to Sweetwell', detail: ringOpen(state) ? 'The traders are there now' : 'Traders Wed from 4 PM, scale daily 9 to 2', icon: 'sacks', at: SPOTS.scale });
  return todos.filter((todo, i): todo is Todo => todo !== null && todos.findIndex(other => other?.title === todo.title) === i);
}

export interface Agenda { road: Todo | null; plot: Todo | null; chores: Todo[] }
export const agendaOf = (state: SimState): Agenda => ({
  road: hushed(state) ? { title: 'The case is asleep', detail: 'You ate the sweets', icon: 'petition' } : ROAD[roadStep(state)](state),
  plot: PLOT[plotStep(state)](state),
  chores: chores(state),
});

export const onMap = ({ at }: Todo): Point | undefined => at && place(at);
