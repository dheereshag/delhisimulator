import {
  abroadIn, abroadOf, ARRIVES, BUDGETS, budgetFor, CONTENT, dayThere, deliverMail, isLand, LANDS, onTrip, openStay, patchStay, planDone, planFor, rewardPlan, stayOf, withOne, tripDays, type Land,
} from '../life/abroad.ts';
import { companionOf } from '../life/abroad/company.ts';
import { callNow, calledToday, closeStay, HABITS, practise, rentAway, ringHome, sendRent } from '../life/abroad/home.ts';
import { forecast, warmthThere } from '../life/abroad/sky.ts';
import { nameOf } from '../life/dating/people.ts';
import { hasSim } from '../life/flights.ts';
import { CLOCKS, dueHome, HEAD_START, homeward, tripOf, type Country } from '../life/journey.ts';
import { tenancy } from '../life/property/tenancy.ts';
import { rupees } from '../format.ts';
import { STAGES, stageAt } from '../places.ts';
import type { SimState } from '../types.ts';
import { officeCall } from './abroad/office.ts';
import { Place } from './abroad/place.ts';
import { Abroad, clearOut } from './abroad/setting.ts';
import { Souvenirs } from './abroad/souvenirs.ts';
import { furnishStation, mustGoAt } from './abroad/station.ts';
import { Camera } from './trips/camera.ts';
import { pass } from './trips/pass.ts';
import type { System, World } from './world.ts';

/** Minutes before he has to leave at which he looks at his watch. */
const WARNINGS = [180, 45] as const;
const SETTLES = 4.5;
const LOOK = { far: 330, takes: 4 } as const;
/** Mornings between two remarks about a habit. */
const REMARKS = 3;
const DAWN = 5 * 60;

/** Five countries on six pictures, and what comes home from them. */
export function createAbroad(world: World): System {
  let street: Abroad;
  let camera: Camera;
  let souvenirs: Souvenirs;
  let place: Place | null = null;
  let light = 1;
  let known: SimState['life'] | null = null;
  /** Seconds since he arrived, and since he last thought about his plans. */
  let here = 0;
  let looking = 0;
  let moving = false;
  /** The last day that has begun for him. Midnight is not a morning. */
  let greeted = 0;
  const { events } = world.scene;

  const onMap = (land: Land, [x, y]: readonly [number, number]): [number, number] => [STAGES[land].rect[0] + x, STAGES[land].rect[1] + y];
  const stand = (land: Land, at: readonly [number, number]): void => world.teleport(...onMap(land, at));

  // --- Coming and going ---

  /** The airport has let go of him. It is dark. */
  const arrive = (country: Country): void => {
    const land = ARRIVES[country];
    world.apply(openStay);
    stand(land, LANDS[land].at);
    settle();
    looking = LOOK.takes;
  };

  const travel = (to: Land): void => {
    stand(to, LANDS[to].at);
    settle();
    looking = stayOf(world.state).seen.includes(to) ? 0 : LOOK.takes;
  };

  const goHome = (): void => {
    const { country } = tripOf(world.state)!;
    moving = true;
    let news: ReturnType<typeof closeStay>;
    pass(world, (state) => {
      news = closeStay(state, country);
      return homeward(news.state);
    }, () => {
      moving = false;
      leave();
      if (news.kept) world.toast('Kept the budget', { icon: 'cash', tone: 'gold', text: `“${news.kept}”, you said, and then you did.` });
      if (news.habit) world.toast(`Taken home: ${HABITS[country].title.toLowerCase()}`, { icon: 'ab-guide', tone: 'gold', text: 'It weighs nothing, and nobody at the border asked.' });
      events.emit('journey:home', country);
    });
  };

  /** He has looked at the clock too late, or not at all. Somebody else has. */
  function sentHome(): void {
    world.toast('Nearly without me', { icon: 'fly-plane', text: 'Somebody came running with my suitcase, pointed at a clock and put us both on the airport train.' });
    goHome();
  }

  function settle(): void {
    const at = stageAt(world.player.x, world.player.y);
    const country = abroadIn(world.state);
    const wanted = isLand(at) && country === LANDS[at].country ? at : null;
    if (place?.land === wanted || (!place && !wanted)) return;
    leave();
    if (wanted) open(wanted);
  }

  function open(land: Land): void {
    clearOut(world);
    street.land = land;
    street.look();
    place = new Place(world, street, land, light);
    furnishStation(place.guest, travel, goHome);
    here = 0;
    known = null;
  }

  function leave(): void {
    if (!place) return;
    place.destroy();
    place = null;
    looking = 0;
    clearOut(world);
    for (const id of ['abroad', 'abroad:home']) world.track(id, null);
  }

  /** Whoever faints wakes up in his room in Delhi, unless that is five thousand kilometres away. */
  function rescue(country: Country): void {
    const land = ARRIVES[country];
    const { at } = CONTENT[land].bed;
    moving = true;
    pass(world, openStay, () => {
      moving = false;
      stand(land, [at[0], at[1] + 8]);
      settle();
      const who = companionOf(world.state);
      world.speak(who
        ? `I fainted. ${nameOf(who)} got me here with the help of two strangers and a trolley, and has sat on my suitcase ever since. She says that I talked about lentils.`
        : 'I fainted. Somebody carried me here, put my shoes side by side and left a bottle of water. There is no name on it. I would have liked to say the word I have learnt.', 5600);
    });
  }

  // --- What he has in mind ---

  function remind(): void {
    const { state } = world;
    const country = abroadIn(state);
    if (!country || !place) return;
    const { land } = place;
    const aims = planFor(state);
    const next = aims.find(({ done, land: at }) => !done && at === land);
    const elsewhere = aims.find(({ done }) => !done);
    const nothing = elsewhere ? `The list is for ${LANDS[elsewhere.land].name}. Here I am free.` : 'Nothing left on the list. The best part.';
    const target = next ? CONTENT[land].deeds.find(({ id }) => id === next.id)!.at : null;
    const [x, y] = target ? onMap(land, target) : [0, 0];
    world.track('abroad', { title: `${LANDS[land].name}, day ${dayThere(state)} of ${Math.max(1, tripDays(state))}`, detail: next?.title ?? nothing, icon: 'ab-guide', order: 12, ...target && { target: { x, y } } });
    const last = state.day >= tripOf(state)!.until;
    world.track('abroad:home', last ? { title: 'The plane home', detail: `To the station by ${mustGoAt(country)}`, icon: 'fly-plane', order: 1 } : null);
  }

  /** He promises himself something, as everybody does on the first day. */
  function promise(country: Country): void {
    place!.guest.menu('How much may a day cost me?', BUDGETS.map(({ id, name, share }) => ({
      id, icon: 'cash', label: `${name} · ${rupees(budgetFor(country, share))} a day`,
      run: () => {
        world.apply(s => patchStay(s, { budget: budgetFor(country, share) }));
        place?.guest.say(id === 'once' ? 'I am only here once. My bank account also exists only once.' : 'Written down, underlined twice. The wallet has read it as well.');
      },
    })), undefined, null);
  }

  function think(country: Country): void {
    if (here < SETTLES || !world.free) return;
    if (!stayOf(world.state).budget) return promise(country);
    if (planDone(world.state)) {
      world.apply(rewardPlan);
      world.audio.cue('level-up', { volume: 0.1 });
      world.toast('Everything on the list', { icon: 'stars', tone: 'gold', text: 'Three out of three. Nobody checked. I did.' });
    }
    officeCall(place!.guest);
  }

  function call(): void {
    const country = abroadIn(world.state);
    if (!country || !place) return;
    const { guest } = place;
    if (!world.free) return world.toast('Not now', { icon: 'soc-phone', text: 'Your hands are busy.' });
    if (!hasSim(world.state)) return guest.say('No signal. My phone is a small, expensive mirror until I buy a card for it.');
    const again = calledToday(world.state);
    world.audio.cue('phone', { volume: 0.1 });
    guest.teller.tell(again ? ['Twice in one day? Now I am worried. … No? Good. Then tell me again what you ate.'] : callNow(world.state, country).beats, { name: 'Mum', at: world.player }, () => world.apply(state => ringHome(state, country)));
  }

  function payFromHere(): void {
    const owed = rentAway(world.state);
    if (owed === null || world.state.balanceInr < owed) return;
    const { payTo } = tenancy(world.state);
    world.apply(sendRent);
    world.audio.cue('coin', { volume: 0.1 });
    world.toast(`Sent ${rupees(owed)} home`, { icon: 'cash', tone: 'good', text: `To ${payTo}, across several time zones.` });
  }

  // --- Time ---

  function watchTheClock(before: SimState, country: Country): void {
    const { state } = world;
    const trip = tripOf(state)!;
    const at = (when: SimState): number => (trip.until - when.day) * 1440 + CLOCKS[country].home - HEAD_START - when.minuteOfDay;
    const [was, left] = [at(before), at(state)];
    if (left > 0 && WARNINGS.some(limit => was > limit && left <= limit)) world.toast(`To the station by ${mustGoAt(country)}`, { icon: 'fly-plane', text: 'The airport train does not wait, and the plane less so.' });
  }

  function morning(): void {
    const { state } = world;
    greeted = state.day;
    if (place) {
      const { land } = place;
      world.toast(`${LANDS[land].name}, day ${dayThere(world.state)}`, { icon: 'ab-guide', text: `${forecast(land, state.day)}, up to ${warmthThere(land, state.day, 870)}°` });
    }
    if (onTrip(state)) return;
    const habit = practise(world.state);
    if (!habit) return;
    world.apply(() => habit.state);
    if (state.day % REMARKS === 0) world.speak(habit.line, 4200);
  }

  function lookRound(dt: number): void {
    if (looking <= 0 || !place) return;
    if (looking === LOOK.takes) {
      world.audio.cue('quest', { volume: 0.08 });
      const { land } = place;
      world.apply(state => patchStay(state, { seen: withOne(stayOf(state).seen, land) }));
      world.speak(LANDS[land].first, 6500);
    }
    looking -= dt;
    if (world.player.body!.velocity.length() > 4) looking = 0;
    world.scene.cameras.main.followOffset.x -= LOOK.far * Math.min(1, dt * 3);
  }

  function refresh(): void {
    if (known === world.state.life) return;
    known = world.state.life;
    remind();
    souvenirs.refresh();
  }

  return {
    create() {
      place = null;
      moving = false;
      greeted = world.state.day;
      clearOut(world);
      street = new Abroad(world);
      camera = new Camera(world, () => place?.picture.view.farLeft ?? null);
      souvenirs = new Souvenirs(world);
      events.on('journey:land', arrive);
    },
    update(dt) {
      const country = abroadIn(world.state);
      settle();
      refresh();
      camera.update(dt);
      if (!country || moving) return;
      if (!place) {
        if (world.free) rescue(country);
        return;
      }
      here += dt;
      street.look();
      place.update(dt);
      place.sounds();
      lookRound(dt);
      if (world.free && dueHome(world.state)) return sentHome();
      think(country);
    },
    time(before) {
      const country = abroadIn(world.state);
      if (before.day !== world.state.day) {
        world.apply(openStay);
        if (!onTrip(world.state) && abroadOf(world.state).mail.length + Object.keys(abroadOf(world.state).posted).length) world.apply(deliverMail);
        remind();
      }
      if (greeted !== world.state.day && world.state.minuteOfDay >= DAWN) morning();
      if (country && place) watchTheClock(before, country);
    },
    light(day) {
      light = day;
      place?.picture.view.light(day);
    },
    command(action) {
      if (action === 'abroad:call') call();
      else if (action === 'abroad:rent') payFromHere();
      else if (action === 'abroad:unpack') souvenirs.open();
      else if (action === 'trips:camera' && place) camera.raise();
      else return false;
      return true;
    },
    destroy() {
      events.off('journey:land', arrive);
      camera.destroy();
      place?.destroy();
      place = null;
    },
  };
}
