import { registerAtlas } from '../art/landmarks/atlas.ts';
import { props } from '../art/festivals.ts';
import { printOf } from '../art/festivals/print.ts';
import { carries, missed, occasionOn, remember, took, type Occasion } from '../life/festivals.ts';
import { onTrip } from '../life/journey.ts';
import { PLACES, placeAt, stageAt } from '../places.ts';
import { daylight } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { Wardrobe } from './crowd/figure.ts';
import { CART, openCart, wareOf } from './festivals/cart.ts';
import { FarRockets } from './festivals/farRockets.ts';
import { Party, type Crew, type Moment, type Plan } from './festivals/party.ts';
import { plate } from './festivals/plate.ts';
import { PLANS } from './festivals/plans.ts';
import { FESTIVAL_ATLAS, Show } from './festivals/show.ts';
import { Stains } from './festivals/stains.ts';
import { Hands } from './gali/hands.ts';
import type { System, World } from './world.ts';

const LISTED = ['festival', 'festival-next'] as const;
/** The street is told at seven, or whenever he gets up. */
const MORNING = 7 * 60;
/** After this nothing more will happen, and somebody takes the photograph. */
const LATE = 23.6 * 60;

const clock = (hour: number): string => {
  const minutes = Math.round(hour % 1 * 60);
  return `${(Math.floor(hour) + 11) % 12 + 1}${minutes ? ':' + String(minutes).padStart(2, '0') : ''} ${hour % 24 < 12 ? 'AM' : 'PM'}`;
};

/** Eight Sundays a year for which the whole street gets ready, and the days on either side of them. */
export function createFestivals(world: World): System {
  let show: Show;
  let stains: Stains;
  let rockets: FarRockets;
  let crew: Crew;
  let party: Party | null = null;
  let plan: Plan;
  let day = 0;

  const open = ({ when, hours, after, ready, id }: Moment, now: Party): boolean =>
    now.since >= when[0] && now.since <= when[1] && !now.did(id) && now.hour < hours[1] && (!after || now.did(after)) && (ready?.(world.state) ?? true);
  const offered = (moment: Moment, now: Party): boolean => open(moment, now) && now.hour >= moment.hours[0] && !(moment.dry && now.wet) && !now.busy && now.breath <= 0;

  // --- Putting up and taking down ---

  function build(occasion: Occasion): void {
    const now = party = new Party(world, occasion, crew);
    if (now.since <= 0) openCart(now);
    plan = PLANS[occasion.id](now);
    now.moments = plan.moments;
    for (const moment of plan.moments) offer(moment, now);
    now.shade(daylight(world.state.minuteOfDay));
  }

  function offer(moment: Moment, now: Party): void {
    const { prompt, start } = moment;
    if (!prompt || !start || now.since < moment.when[0] || now.since > moment.when[1]) return;
    now.spot({
      id: `festival-${moment.id}`, at: moment.at, radius: moment.radius ?? 24, speaker: moment.speaker,
      // Whoever runs it has more to offer today than small talk.
      get first() { return !!moment.speaker && !lacks(moment); },
      prompt: () => offered(moment, now) ? prompt : null, use: () => lacks(moment) ? ask(moment) : start(now),
    });
  }

  function clear(): void {
    if (party) plan.destroy?.();
    party?.destroy();
    party = null;
  }

  const lacks = ({ needs }: Moment): boolean => !!needs && !carries(world.state, needs);

  function ask({ needs }: Moment): void {
    const { label, price } = wareOf(needs!);
    world.speak(`First I need ${label}. The cart by the lane has it, for ₹${price}.`, 3600);
  }

  function rebuild(): void {
    ({ day } = world.state);
    clear();
    const occasion = occasionOn(day);
    if (occasion) build(occasion);
    plate(world, missed(world.state));
  }

  // --- The lines in his list ---

  /** Whatever closes first, the newest of those before the others, and after it whatever opens next. */
  function agenda(now: Party): Moment[] {
    const all = plan.moments.filter(moment => open(moment, now));
    const waits = ({ hours }: Moment): boolean => now.hour < hours[0];
    return [...all.filter(moment => !waits(moment)).sort((a, b) => a.hours[1] - b.hours[1] || b.hours[0] - a.hours[0]), ...all.filter(waits).sort((a, b) => a.hours[0] - b.hours[0])];
  }

  function nameOf({ x, y }: { x: number; y: number }): string {
    const place = placeAt(x, y, 60);
    return place ? `${PLACES[place].name} · ` : stageAt(x, y) === 'gali' ? 'In the lane · ' : '';
  }

  function detailOf(moment: Moment, now: Party): string {
    const { hours: [from, to], dry, detail } = moment;
    const place = nameOf(moment.at);
    if (now.hour < from) return `${place}From ${clock(from)}`;
    if (lacks(moment)) return `Buy ${wareOf(moment.needs!).goods} at the cart`;
    if (dry && now.wet) return 'As soon as the rain stops';
    return detail?.() ?? `${place}${now.since < 0 ? 'Before Sunday, until' : 'Until'} ${clock(to)}`;
  }

  /** On the day itself he also sees what comes after. */
  function follow(): void {
    const now = party;
    if (!now) return;
    const next = now.act ? [] : agenda(now);
    LISTED.forEach((id, i) => {
      const moment = i && !now.today ? undefined : next[i];
      now.track(id, moment ? { title: moment.title, detail: detailOf(moment, now), icon: moment.icon, target: targetOf(moment, now), order: (now.today ? 4 : 16) + i / 10, offer: true } : null);
    });
  }

  function targetOf(moment: Moment, now: Party): { x: number; y: number } {
    const { x, y } = lacks(moment) && now.hour >= moment.hours[0] ? CART : moment.at;
    return { x, y };
  }

  // --- Morning and night ---

  function greet(): void {
    const { state } = world;
    if (!party?.today || state.life.festivals.greeted === day || state.minuteOfDay < MORNING || state.phase !== 'exploring' || onTrip(state)) return;
    const { id, festival } = party.occasion;
    world.apply(now => ({ ...now, life: { ...now.life, festivals: { ...now.life.festivals, greeted: day } } }));
    world.scene.events.emit('day:festival', id);
    world.audio.cue('bell', { volume: 0.1 });
    world.toast(`${festival.name} is today`, { text: party.wet ? 'It is raining. Nobody has cancelled anything.' : festival.tease, tone: 'gold', icon: 'festival-lamp' });
  }

  /** One photograph of everybody, when there is nothing left to do or the day is over. */
  function photograph(now: Party, over: boolean): void {
    const { key, festival, year } = now.occasion;
    const today = plan.moments.filter(({ when }) => when[0] <= 0 && when[1] >= 0);
    const count = took(world.state, key, today.map(({ id }) => id));
    if (!count || world.state.life.outings.festivals.includes(key) || (!over && today.some(moment => open(moment, now)))) return;
    const note = plan.note();
    world.apply(state => remember(state, now.occasion, note, [...now.came]));
    world.audio.cue('level-up', { volume: 0.12 });
    if (world.state.day !== now.occasion.day) return world.toast(`In the album: ${festival.name}`, { text: note, tone: 'gold', icon: 'fest-photo' });
    world.hud({ type: 'card', card: { kicker: year > 1 ? `Year ${year}` : 'For the wall', title: festival.name, picture: printOf(world.state, world.state.life.festivals.album.at(-1)!), tone: 'gold', button: 'Keep it', lines: [note, 'It is in the album, in the Calendar on your phone.'] } });
  }

  /** The day is over, with him or without him. */
  function close(last: Party): void {
    photograph(last, true);
    if (plan.over) world.apply(plan.over);
  }

  return {
    create() {
      registerAtlas(world.scene, FESTIVAL_ATLAS, props);
      show = new Show(world);
      crew = { show, wardrobe: new Wardrobe(world.scene), hands: new Hands(world) };
      stains = new Stains(world);
      rockets = new FarRockets(world, show);
      day = 0;
      rebuild();
    },
    update(dt) {
      if (party && !world.state.incident) {
        party.update(dt);
        plan.update?.(dt);
        // The last words of the day are heard out first.
        if (world.free && !world.state.riding && !world.state.speech && party.today) photograph(party, world.state.minuteOfDay >= LATE);
      }
      follow();
      greet();
      rockets.update(dt);
      show.update(dt);
    },
    time(before: SimState) {
      if (world.state.day === day) return;
      const last = party;
      ({ day } = world.state);
      if (last?.today && before.day === last.occasion.day) close(last);
      rebuild();
    },
    light: light => party?.shade(light),
    destroy() {
      clear();
      show.destroy();
      stains.destroy();
    },
  };
}
