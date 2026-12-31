import type Phaser from 'phaser';
import { local, place, SPOTS } from '../../art/country/plan.ts';
import { waterThings } from '../../art/country/shaft.ts';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { applyEffects } from '../../life/effects.ts';
import { did, didToday } from '../../life/farm.ts';
import { drew, drinkUp, fillPot, hotDay, litresCarried, MOST_LITRES, potsFor, potWaiting, RETURN, rinse, shoulder, useWater } from '../../life/farm/water.ts';
import { earn } from '../../life/respect.ts';
import { takeTime } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import type { Point } from '../world.ts';
import { villager, type Who } from './cast.ts';
import type { Figure } from './figure.ts';
import { spot, type Land, type Part } from './land.ts';
import { Birds } from './wells/birds.ts';
import { Company, type Fetcher } from './wells/company.ts';
import { WATER_ATLAS } from './wells/cutaway.ts';
import { drawing } from './wells/draw.ts';
import { DRANK, DRANK_HOT, ECHOES, THANKS, verdict } from './wells/lines.ts';
import { Pole } from './wells/pole.ts';

interface Well { id: string; piece: string; at: Point; people: readonly Who[]; fetchers: readonly Fetcher[] }

const DOORS = { council: { x: 1010, y: 662 }, brick: { x: 962, y: 906 }, shop: { x: 748, y: 662 }, tall: { x: 1838, y: 662 }, rose: { x: 1954, y: 662 }, lime: { x: 1432, y: 662 }, blue: { x: 602, y: 914 } } as const;
const WELLS: readonly Well[] = [
  { id: 'square', piece: 'square-well', at: SPOTS.squareWell, people: ['bimla', 'harpal', 'dharampal'], fetchers: [{ id: 'rose', home: DOORS.brick }, { id: 'lilac', home: DOORS.council }, { id: 'child', home: DOORS.shop }] },
  { id: 'sweet', piece: 'well', at: SPOTS.well, people: ['phoolwati'], fetchers: [{ id: 'teal', home: DOORS.tall }, { id: 'imp', home: DOORS.lime }, { id: 'rose', home: DOORS.rose }] },
  { id: 'field', piece: 'field-well', at: SPOTS.fieldWell, people: ['kamla'], fetchers: [{ id: 'lilac', home: DOORS.blue }, { id: 'child', home: DOORS.blue }] },
];
const TROUGHS: readonly Point[] = [{ x: 1160, y: 868 }, { x: 676, y: 858 }, { x: 1532, y: 836 }];
/** How far away somebody may sit and still have a pot at this well. */
const HANDS_OVER = 130;
const REACH = 38;
/** What a trough drinks. */
const TROUGH_LITRES = 15;

/** The wells of two villages, whoever is standing round them, and whatever he carries away from them. */
export function wells(land: Land): Part {
  const { world, works, talk, folk } = land;
  registerAtlas(world.scene, WATER_ATLAS, waterThings);
  const pole = new Pole(world);
  const all = WELLS.map(well => {
    const image = land.stage.props.find(well.piece)!;
    return { image, company: new Company(world, well.at, well.fetchers, image), birds: new Birds(world, well.at) };
  });
  stepOut();

  /** Whoever saved the game where there is a wall now stands beside it, and so does his scooter. */
  function stepOut(): void {
    const { player, scooter } = world;
    for (const { at } of WELLS) {
      const inside = (thing: Point): boolean => { const { x, y } = local(thing); return Math.abs(x - at.x) < 31 && y > at.y - 30 && y < at.y + 3; };
      const beside = place({ x: at.x, y: at.y + 10 });
      if (inside(player)) (player.body as Phaser.Physics.Arcade.Body).reset(beside.x, beside.y);
      if (inside(scooter)) world.park(beside.x + 40, beside.y + 8);
    }
  }

  const today = (lines: readonly string[]): string => lines[world.state.day % lines.length];

  /** Everybody near enough to be handed a pot, who has not had one today. */
  const waiting = ({ people, at }: Well): Figure[] => people.filter(who => potWaiting(world.state, who)).map(who => folk.find(who))
    .filter(({ visible, here }) => visible && Math.hypot(here.x - at.x, here.y - at.y) < HANDS_OVER);

  function draw(i: number, buckets: 1 | 2, then: (full: number) => void): void {
    works.start(drawing(world, { at: WELLS[i].at, image: all[i].image, buckets, done: full => {
      world.apply(state => drew(state, full));
      then(full);
    } }));
  }

  function choices(well: Well): MenuOption[] {
    const { state } = world;
    const again = didToday(state, 'well-drink');
    const options: MenuOption[] = [{ id: 'drink', icon: 'coldwater', label: `Drink, and wash the dust off · 8 min${again ? '' : ` · +${hotDay(state.day) ? 9 : 6} energy`}` }];
    for (const { who } of waiting(well)) options.push({ id: who, icon: 'gift-pot', label: `Fill ${villager(who as Who).name}’s pot · 4 min` });
    if (litresCarried(state) < MOST_LITRES) options.push({ id: 'pole', icon: 'buckets', label: `Two buckets to carry · 5 min · ${MOST_LITRES} l for a field or an animal` });
    if (litresCarried(state)) options.push({ id: 'back', icon: 'next', label: 'Pour the buckets back' });
    options.push({ id: 'shout', icon: 'eye', label: 'Only look, and shout something' });
    return options;
  }

  function use(i: number): void {
    world.menu({ title: 'What is the water for?', options: choices(WELLS[i]) }, id => {
      if (id === 'drink') return draw(i, 1, refresh);
      if (id === 'pole') return draw(i, 2, carry);
      if (id === 'back') return pole.putDown('Back where it came from. It did not say anything.');
      if (id === 'shout') return shout();
      draw(i, 1, () => handOver(folk.find(id as Who)));
    }, { cancel: 'Nothing' });
  }

  function refresh(full: number): void {
    world.apply(state => rinse(drinkUp(state)));
    world.audio.cue('slurp', { volume: 0.14 });
    world.speak(full < 0.75 ? verdict(full) : today(hotDay(world.state.day) ? DRANK_HOT : DRANK), 3600);
  }

  function handOver(by: Figure): void {
    const who = by.who as Who;
    world.apply(state => fillPot(state, who));
    const times = potsFor(world.state, who);
    if (times === RETURN) world.float('+2 groceries', 'good');
    talk.say(by, THANKS[who]![(times - 1) % RETURN]);
  }

  function carry(full: number): void {
    const first = !litresCarried(world.state) && !world.state.life.farm.did.pole;
    world.apply(state => did(shoulder(state, full), 'pole'));
    world.speak(verdict(full), 3000);
    if (first) world.toast('Two buckets on a pole', { text: 'They swing more the longer you walk. Stand still for a moment and they settle. Pour them out at a field, a trough or an animal.' });
  }

  function shout(): void {
    world.menu({ title: 'Cool air, a round piece of sky, and me in the middle of it. What do I shout?', options: ECHOES.map(([word], n) => ({ id: String(n), label: word, icon: 'next' as const })) }, id => {
      const again = didToday(world.state, 'well');
      world.apply(state => did(takeTime(state, 3, { fun: again ? 1 : 7 }), 'well'));
      world.shout(ECHOES[Number(id)][1], { x: world.player.x, y: world.player.y - 6 }, 'The well', 3800);
    }, { cancel: 'Nothing. Only look' });
  }

  const onFoot = (): boolean => !world.state.riding && !world.state.pushing;
  for (const [i, { id, at }] of WELLS.entries()) spot(land, 'well-' + id, { x: at.x, y: at.y - 6 }, REACH, () => onFoot() ? 'Draw water' : null, () => use(i));

  for (const [i, at] of TROUGHS.entries()) spot(land, 'trough-' + i, { x: at.x, y: at.y - 2 }, 28, () => litresCarried(world.state) > 1 && !didToday(world.state, 'trough-' + i) ? 'Fill the trough' : null, () => {
    world.apply(state => earn(applyEffects(did(useWater(state, TROUGH_LITRES), 'trough-' + i), { fun: 5 }), 'village', 1));
    world.audio.cue('pour', { volume: 0.12 });
    world.speak('Somebody’s buffalo will find that this evening and have no idea whom to thank.', 3400);
  });

  return {
    update(dt) {
      pole.update(dt);
      for (const { company, birds } of all) {
        company.update(dt, works.busy);
        birds.update(dt);
      }
    },
    refresh() { for (const { company } of all) company.hour(); },
    leave: () => pole.putDown(),
  };
}
