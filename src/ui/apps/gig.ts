import { castSprite, type CastId } from '../../game/art/gig/cast.ts';
import { render } from '../../game/art/pix.ts';
import type { Job, Offer } from '../../game/life/gig.ts';
import { cargoOf, faceOf } from '../../game/life/gig/door.ts';
import { DROPS } from '../../game/life/gig/goods.ts';
import { bagSize, condition, minutesLeft, placeOf, RIDES_AFTER, surge, TIERS } from '../../game/life/gig/orders.ts';
import { PASSENGERS } from '../../game/life/gig/passengers.ts';
import { isRegular, REGULARS, type Regular, type RegularId } from '../../game/life/gig/regulars.ts';
import { BONUS, personOf, weekOf } from '../../game/life/gig/settle.ts';
import { stat } from '../../game/life/stats.ts';
import type { SimState } from '../../game/types.ts';
import { distance } from '../../game/format.ts';
import { risk } from '../../game/systems/gig/lines.ts';
import { bar, button, el, heading, icon, row, rupees } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';

const TABS = { work: 'Work', people: 'People', records: 'Records' } as const;
type Tab = keyof typeof TABS;
let tab: Tab = 'work';

const faces = new Map<CastId, string>();

/** Head and shoulders, cut from the same drawing that stands at the door. */
function face(id: CastId, known = true): HTMLElement {
  if (!faces.has(id)) {
    const pix = render({ ...castSprite(id), frames: 1 });
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [16, 15];
    canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), 0, -1);
    faces.set(id, canvas.toDataURL());
  }
  const image = el('img', 'size-full object-cover object-top [image-rendering:pixelated]');
  image.src = faces.get(id)!;
  image.alt = '';
  if (!known) image.style.filter = 'brightness(0) opacity(0.45)';
  return el('div', 'size-11 shrink-0 overflow-hidden rounded-lg border-2 border-ink/70 bg-[#cfe3d6]', image);
}

const starText = (rating: number): string => '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));

function badge({ state, run }: AppContext): HTMLElement {
  const { tier, rating, online, streak } = state.life.gig;
  const { name, color } = TIERS[tier];
  const top = el('div', 'flex items-center gap-2',
    icon(tier >= 2 ? 'gig-jacket' : 'gig-app', 'size-10'),
    el('div', 'min-w-0 flex-1 leading-tight',
      el('div', 'text-sm font-bold', `${name} rider`),
      el('div', 'text-[12px]', el('span', 'text-[#ffe08a]', starText(rating)), ` ${rating.toFixed(2)}`),
      streak > 1 && el('div', 'text-[11px] text-white/85', `${streak} good ones in a row`)),
    button(online ? 'Go offline' : 'Go online', () => run(online ? 'gig:offline' : 'gig:online'), { primary: !online }));
  const card = el('div', 'grid gap-2 rounded-xl border-2 border-ink p-2.5 text-white', top, progress(state));
  card.style.background = `linear-gradient(120deg, #c2570f, #8f3d0c 70%, ${color})`;
  return card;
}

function progress(state: SimState): HTMLElement | null {
  const next: typeof TIERS[number] | undefined = TIERS[state.life.gig.tier + 1];
  if (!next) return el('div', 'text-[11px] text-white/85', 'There is no tier after this. I checked.');
  const done = stat(state, 'deliveries') + stat(state, 'rides');
  const stars = state.life.gig.rating >= next.rating ? '' : ` and ${next.rating.toFixed(1)} stars`;
  return el('div', 'grid gap-1 text-[11px]', el('div', '', `${next.name}: ${Math.min(done, next.deliveries)}/${next.deliveries} orders${stars}`), bar(done / next.deliveries, '#ffd77a', 'h-1.5 bg-black/30'));
}

function tabs({ refresh }: AppContext): HTMLElement {
  return el('div', 'grid grid-cols-3 gap-1.5', ...(Object.keys(TABS) as Tab[]).map(id => button(TABS[id], () => {
    tab = id;
    refresh();
  }, { primary: tab === id, className: 'text-center' })));
}

/** Who it is for, and how far their story has come. */
function orderedBy(offer: Offer, state: SimState): string {
  const { name } = personOf(offer as Job);
  if (!isRegular(offer.who)) return offer.kind === 'ride' ? `Bike taxi · ${name}` : `For ${name}`;
  const times = state.life.gig.met[offer.who]?.times ?? 0;
  const { length } = REGULARS[offer.who].beats;
  if (!times) return 'For somebody new';
  return times < length ? `For ${name} · Story ${times + 1} of ${length}` : `For ${name}, an old friend`;
}

function offerCard(offer: Offer, { state, run }: AppContext): HTMLElement {
  const { icon: picture, label } = cargoOf(offer as Job);
  const known = !isRegular(offer.who) || !!state.life.gig.met[offer.who];
  const full = state.life.gig.bag.length >= bagSize(state);
  const forever = offer.minutes > 100;
  return el('div', 'grid gap-1.5 rounded-xl border-2 border-ink/60 bg-white/70 p-2',
    el('div', 'flex items-center gap-2', face(faceOf(offer.who), known),
      el('div', 'min-w-0 flex-1 leading-tight',
        el('div', 'text-xs font-bold', label),
        el('div', 'text-[11px]', orderedBy(offer, state)),
        el('div', 'text-[11px] text-ink/75', `${placeOf(offer.from).name} → ${DROPS[offer.to].name}`)),
      el('div', 'grid justify-items-center', el('b', 'font-hud text-xl font-normal', rupees(offer.fare)), icon(picture, 'size-7'))),
    el('div', 'flex items-center gap-1 text-[11px]',
      ...[distance(offer.away + offer.px), forever ? 'No hurry' : `${offer.minutes} min`, risk(offer), offer.surge].filter(Boolean).map(text => el('span', 'rounded-full bg-ink/10 px-1.5 py-0.5', text))),
    el('div', 'flex gap-1.5',
      button('Take it', () => run('gig:take', String(offer.id)), { primary: true, disabled: full, className: 'flex-1 text-center' }),
      button('Skip', () => run('gig:skip', String(offer.id)))));
}

function jobCard(job: Job, { state, run }: AppContext): HTMLElement {
  const { icon: picture, label } = cargoOf(job);
  const left = minutesLeft(state, job);
  const ride = job.kind === 'ride';
  const to = ride ? DROPS[job.to].name : `${personOf(job).name}, ${DROPS[job.to].name}`;
  const where = job.stage === 'carry' ? `To ${to}` : `${ride ? 'Pick up' : 'Collect'} at ${placeOf(job.from).name}`;
  const time = left > 100 ? 'No hurry' : left >= 0 ? `${left} min left` : `${-left} min late`;
  return el('div', 'grid gap-1.5 rounded-xl border-2 border-ink/60 bg-[#ffe9c4] p-2',
    row(picture, label, `${where} · ${time}${job.stage === 'carry' ? ` · ${condition(state, job)}% ${ride ? 'calm' : 'intact'}` : ''}`,
      button('Cancel', () => run('gig:cancel', String(job.id)))));
}

const count = (have: number, all: number): HTMLElement => el('span', 'tabular-nums', `${have}/${all}`);

/** Four boxes, stamped one by one. */
function punchCard(state: SimState): HTMLElement {
  const { doneToday, earnedOn } = state.life.gig;
  const done = (earnedOn === state.day ? doneToday : 0) % BONUS.every;
  return el('div', 'flex items-center gap-1.5 rounded-xl bg-white/60 p-2',
    ...Array.from({ length: BONUS.every }, (_, i) => el('div', 'grid size-9 place-items-center rounded-lg border-2 border-dashed border-ink/40',
      i < done ? icon('gig-app', 'size-7') : i === BONUS.every - 1 ? el('b', 'text-[10px] whitespace-nowrap', '₹' + BONUS.rupees) : null)),
    el('div', 'flex-1 pl-1 text-[11px] leading-tight text-ink/75', `Every fourth order of the day adds ₹${BONUS.rupees}.`));
}

function work(context: AppContext): HTMLElement[] {
  const { state } = context;
  const { online, board, bag, keepsakes } = state.life.gig;
  const { share, why } = surge(state);
  const waiting = online ? 'Nothing yet. The app is thinking.' : state.zone === 'street' ? 'Offline. Go online here, or press O on the street.' : 'Go online, then step out to the street.';
  return [
    share > 0 && el('div', 'rounded-xl bg-[#d4524a] px-2.5 py-1.5 text-xs font-bold text-white', `Surge +${Math.round(share * 100)}% · ${why}`),
    ...bag.length ? [heading('In the bag', count(bag.length, bagSize(state))), ...bag.map(job => jobCard(job, context))] : [],
    heading('Offers'),
    ...board.length ? board.map(offer => offerCard(offer, context)) : [el('p', 'px-1 text-xs text-ink/70', waiting)],
    heading('Today'), punchCard(state),
    el('p', 'px-1 text-[11px] leading-snug text-ink/65', tip(state, keepsakes)),
  ].filter(part => !!part);
}

function tip(state: SimState, keepsakes: readonly string[]): string {
  const done = stat(state, 'deliveries');
  if (!done) return 'Stop beside a person with a bouncing pin and press E. Potholes shake the food. So does braking hard.';
  if (done < RIDES_AFTER) return `Bike taxi opens after ${RIDES_AFTER} deliveries. People sit behind you and have views.`;
  if (bagSize(state) === 1) return 'An insulated box on the scooter holds a second order and keeps the first one hot.';
  return keepsakes.includes('map') ? 'Mrs. Kulkarni’s map adds four minutes to every order.' : 'Kindness always lands. A joke pays better, when it lands.';
}

function regular(id: RegularId, state: SimState): HTMLElement {
  const { name, role, home, beats, gift }: Regular = REGULARS[id];
  const times = state.life.gig.met[id]?.times ?? 0;
  const dots = el('div', 'mt-1 flex gap-1', ...beats.map((_, i) => el('span', `size-2 rounded-full border border-ink/50 ${i < times ? 'bg-[#e8791b]' : 'bg-transparent'}`)));
  const met = !!state.life.gig.met[id];
  return el('div', 'flex items-center gap-2 rounded-xl bg-white/60 p-1.5', face(id, met),
    el('div', 'min-w-0 flex-1 leading-tight',
      el('div', 'text-xs font-bold', met ? name : 'Somebody hungry'),
      el('div', 'text-[11px] text-ink/75', met ? role : DROPS[home].name), dots),
    times >= beats.length && icon(gift.icon, 'size-8'));
}

function people({ state }: AppContext): HTMLElement[] {
  const { met, keepsakes } = state.life.gig;
  const ids = (Object.keys(REGULARS) as RegularId[]).sort((a, b) => (met[b]?.times ?? -1) - (met[a]?.times ?? -1));
  const gifts = Object.values(REGULARS).filter(({ gift }) => keepsakes.includes(gift.id));
  const riders = (Object.keys(PASSENGERS) as (keyof typeof PASSENGERS)[]).filter(id => met[id]);
  return [
    heading('Regulars', count(ids.filter(id => met[id]).length, ids.length)), ...ids.map(id => regular(id, state)),
    heading('Back seat', count(riders.length, Object.keys(PASSENGERS).length)),
    riders.length ? el('div', 'flex flex-wrap gap-1.5', ...riders.map(id => el('div', 'grid w-16 justify-items-center text-center text-[10px] leading-tight', face(id), PASSENGERS[id].name)))
      : el('p', 'px-1 text-xs text-ink/70', 'Nobody yet. The seat is dusted.'),
    ...gifts.length ? [heading('Kept'), ...gifts.map(({ gift }) => row(gift.icon, gift.label, gift.note))] : [],
  ];
}

const figure = (label: string, value: string): HTMLElement =>
  el('div', 'rounded-xl bg-white/60 px-2 py-1.5 leading-tight', el('div', 'text-[10px] text-ink/60 uppercase', label), el('div', 'font-hud text-lg font-normal tabular-nums', value));

function records({ state }: AppContext): HTMLElement[] {
  const { best, week, earnedToday, earnedOn, tier } = state.life.gig;
  const thisWeek = week.id === weekOf(state.day) ? week.earned : 0;
  return [
    el('div', 'grid grid-cols-2 gap-1.5',
      figure('Today', rupees(earnedOn === state.day ? earnedToday : 0)), figure('This week', rupees(thisWeek)),
      figure('Best day', rupees(best.day)), figure('Best week', rupees(best.week)),
      figure('Longest streak', String(best.streak)), figure('Most minutes early', String(best.spare)),
      figure('Deliveries', String(stat(state, 'deliveries'))), figure('Perfect', String(stat(state, 'perfectDeliveries'))),
      figure('Passengers', String(stat(state, 'rides'))), figure('Tips', rupees(stat(state, 'tips')))),
    heading('Tiers'),
    ...TIERS.map(({ name, deliveries, rating, perk, color }, i) => {
      const line = row(null, `${name}${i === tier ? ' · You' : ''}`, i ? `${perk}. From ${deliveries} orders at ${rating.toFixed(1)} stars.` : `${perk}.`, i <= tier && icon('gig-star', 'size-5'));
      line.style.borderLeft = `6px solid ${color}`;
      return line;
    }),
  ];
}

const pages: Record<Tab, (context: AppContext) => HTMLElement[]> = { work, people, records };

export const gigApp: PhoneApp = {
  id: 'gig',
  name: 'Zaldi',
  icon: 'gig-app',
  color: '#ffd9ad',
  badge: ({ life: { gig } }) => gig.board.length,
  render: (context) => el('div', 'grid gap-1.5 p-2.5', badge(context), tabs(context), ...pages[tab](context)),
};

