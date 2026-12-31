import { HOUSE, place } from '../../art/country/plan.ts';
import { rupees } from '../../format.ts';
import { applyEffects } from '../../life/effects.ts';
import { did, didToday, DOORS, everDid, farmOf, mine, ROOFS, WALLS, type HouseLook } from '../../life/farm.ts';
import { canHelp, cannotBuild, coverUp, has, help, HOUSE_STAGES, nextStage, order, orderOnLoan, repaint, stageQuotes, TARPAULIN } from '../../life/farm/house.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { Work } from '../gali/handwork.ts';
import type { Figure } from './figure.ts';
import { spot, type Land, type Part } from './land.ts';
import { loanOptions } from './loanMenu.ts';

const PAINT = 400;
const days = (n: number): string => n === 1 ? 'tomorrow' : `in ${n} days`;

/** What one hour of his own hands looks like at each stage, and what it leaves him with. */
const JOBS: Record<string, { work: Work; says: string }> = {
  fence: { work: { verb: 'turns', count: 14 }, says: 'Fourteen posts. One of them is me now, spiritually.' },
  pump: { work: { verb: 'balance', seconds: 9 }, says: 'Forty metres down there is water. It was only waiting for somebody to ask.' },
  room: { work: { verb: 'catch', times: 7 }, says: 'A whole row. Meena took out two bricks and put them back exactly the same. I think that was a compliment.' },
  veranda: { work: { verb: 'calls', count: 8 }, says: 'Tiles go up from hand to hand. Mine is the hand in the middle that everybody shouts at.' },
  upstairs: { work: { verb: 'catch', times: 8 }, says: 'I caught eight pans of cement, and wore only one.' },
  garden: { work: { verb: 'calls', count: 6, memory: true }, says: 'It was the ninth bulb. It is always the ninth bulb.' },
};
const LOOKS: { wall: Record<HouseLook['wall'], string>; roof: Record<HouseLook['roof'], string>; door: Record<HouseLook['door'], string> } = {
  wall: { lime: 'Lime white', butter: 'Butter yellow', sky: 'Sky blue', rose: 'Rose', brick: 'Bare brick' }, roof: { tiles: 'Clay tiles', terrace: 'Flat, with room for a bed' }, door: { blue: 'Blue door', green: 'Green door', red: 'Red door', wood: 'Plain wood' },
};
const DOOR_ICON = { blue: 'doorBlue', green: 'doorGreen', red: 'doorRed', wood: 'doorWood' } as const;

/** Six stages, two builders, and a load of bricks that is on its way. */
export function building(land: Land): Part {
  const { world, talk, folk, hands, stage } = land;
  const heap = stage.piece('brick-stack', { x: 300, y: 742 });
  const sheet = stage.piece('tarpaulin', { x: 334, y: 740 });

  // --- Ordering ---

  const orderable = (state: SimState): boolean => mine(state) && !cannotBuild(state);
  const nextLine = (state: SimState): string => {
    const next = nextStage(state);
    return next ? `Build: ${next.name.toLowerCase()} · ${rupees(next.price)} · ${next.days} days` : '';
  };

  function choose(by: Figure): void {
    const { state } = world;
    const next = nextStage(state)!;
    const options: MenuOption[] = [{ id: 'brick', label: `Pay ${rupees(next.price)} now`, disabled: state.balanceInr < next.price }, ...loanOptions(stageQuotes(state))];
    talk.ask(by, `${next.name}. ${next.days} days if the weather is a gentleman. You get: ${next.brings.toLowerCase()}.`, options, id => {
      const before = farmOf(world.state).house.work;
      world.apply(now => id === 'brick' ? order(now) : orderOnLoan(now, Number(id)));
      if (farmOf(world.state).house.work === before) return;
      talk.say(by, next.bricks ? 'We start tomorrow. The bricks come on Thursday. Or, let us say, the bricks come.' : 'We start tomorrow. Bring tea and no opinions. Or bring opinions, and more tea.');
    });
  }

  function site(by: Figure): void {
    const { work, tarpaulin } = farmOf(world.state).house;
    if (!work) return;
    const next = HOUSE_STAGES[work.stage - 1];
    const options: MenuOption[] = [{ id: 'push', label: canHelp(world.state) ? `${next.job} · one day sooner` : work.readyOn <= world.state.day + 1 ? 'Nothing left that you could make quicker' : 'You have helped enough for today', disabled: !canHelp(world.state) }];
    if (!tarpaulin) options.push({ id: 'tarpaulin', label: `A blue sheet over the bricks · ${rupees(TARPAULIN)} · rain costs no more days`, disabled: world.state.balanceInr < TARPAULIN });
    talk.ask(by, `${next.name}, ready ${days(Math.max(1, work.readyOn - world.state.day))}. ${work.late ? 'The bricks were late, so they will not be early.' : 'Nobody has fallen off anything.'}`, options, id => {
      if (id === 'tarpaulin') {
        world.apply(coverUp);
        return talk.say(by, 'The most important invention in this country. There is nothing that it does not cover.');
      }
      lend();
    });
  }

  function lend(): void {
    const { work } = farmOf(world.state).house;
    if (!work || !canHelp(world.state)) return;
    const { id } = HOUSE_STAGES[work.stage - 1];
    if (world.state.life.needs.energy < 10) return world.speak('My arms are still on their way from yesterday.', 2600);
    hands.start({
      work: JOBS[id].work,
      done: how => {
        world.apply(state => applyEffects(help(state), { energy: -7, fun: how === 'spoilt' ? 3 : 7, xp: { fitness: 10 } }));
        world.speak(how === 'spoilt' ? 'They will do that part again. But they thanked me, and it took them only a moment to decide to.' : JOBS[id].says, 4200);
        world.float('One day sooner', 'good');
      },
    });
  }

  for (const who of ['suresh', 'meena'] as const) {
    talk.offer(
      { who, icon: 'brick', first: who === 'suresh', says: 'I had a dream about your house. It had a roof. That is as far as I got.', label: nextLine, when: orderable, run: choose },
      { who, icon: 'brick', label: 'About the house', when: state => farmOf(state).house.work !== null, run: site },
    );
  }

  // --- Choosing colours ---

  function look(): void {
    const { state } = world;
    const { look: now } = farmOf(state).house;
    const changes = { disabled: state.balanceInr < PAINT };
    world.menu({ title: `Everything in one afternoon · ${rupees(PAINT)} each time`, options: [
      { id: 'wall', icon: 'brick', label: `Walls · ${LOOKS.wall[now.wall]} now`, ...changes }, { id: 'roof', icon: 'farm', label: `Roof · ${LOOKS.roof[now.roof]} now`, ...changes }, { id: 'door', icon: DOOR_ICON[now.door], label: `Door · ${LOOKS.door[now.door]} now`, ...changes },
    ] }, part => pickLook(part as keyof HouseLook));
  }

  function pickLook(part: keyof HouseLook): void {
    const { [part]: now } = farmOf(world.state).house.look;
    const ids: readonly string[] = { wall: WALLS, roof: ROOFS, door: DOORS }[part];
    const names: Record<string, string> = LOOKS[part];
    world.menu({ title: 'Which one?', options: ids.filter(id => id !== now).map(id => ({ id, label: names[id], icon: part === 'door' ? DOOR_ICON[id as HouseLook['door']] : 'brick' })) }, id => {
      world.pass(state => applyEffects(repaint(state, { [part]: id }), { cash: -PAINT, fun: 5 }), () => world.speak('I stood across the field and looked at it for longer than it took to paint.', 3600));
    });
  }

  spot(land, 'paint', { x: HOUSE.x - 62, y: HOUSE.y + 8 }, 20, () => has(world.state, 'room') && mine(world.state) ? 'Paint and tiles' : null, look);

  // --- The site ---

  function tidy(): void {
    const { state } = world;
    const { work, tarpaulin } = farmOf(state).house;
    // Bricks that are late are not there. That is how one can tell.
    const arrived = !!work && (!HOUSE_STAGES[work.stage - 1].bricks || !work.late || work.readyOn - state.day <= HOUSE_STAGES[work.stage - 1].days - 1);
    heap.setVisible(arrived);
    sheet.setVisible(!!work && tarpaulin);
    celebrate(state);
  }

  /** A finished stage is worth stopping for, once. */
  function celebrate(state: SimState): void {
    const { built } = farmOf(state).house;
    const done = HOUSE_STAGES[built - 1];
    if (!done || everDid(state, 'up-' + done.id)) return;
    world.apply(next => applyEffects(did(next, 'up-' + done.id), { fun: 12, mood: 'happy' }));
    world.audio.cue('quest', { volume: 0.2 });
    world.toast(`${done.name}, finished`, { text: `${done.brings}.`, tone: 'gold' });
  }

  spot(land, 'site', { x: 320, y: 750 }, 26, () => folk.find('suresh').visible && farmOf(world.state).house.work && !didToday(world.state, 'site-look') ? 'Look at the site' : null, () => {
    const { work } = farmOf(world.state).house;
    if (!work) return;
    const { x, y } = place({ x: 252, y: 740 });
    world.shout(work.late ? 'The bricks are coming. I have spoken to a man who has seen them.' : 'Everything is under control. I do not say whose.', { x, y }, 'Suresh', 3800);
    world.apply(state => did(state, 'site-look'));
  });

  tidy();
  return { refresh: tidy };
}
