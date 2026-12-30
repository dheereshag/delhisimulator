import { place, SPOTS } from '../../art/country/plan.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import { applyEffects } from '../../life/effects.ts';
import { did, didToday, farmOf, knownOf, mine, patchPart } from '../../life/farm.ts';
import { WEDDING, weddingAsked } from '../../life/farm/house.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { Bonfire } from './bonfire.ts';
import { villager, type Who } from './cast.ts';
import type { Figure } from './figure.ts';
import { spot, type Land } from './land.ts';
import { FLAT } from './painter.ts';
import { playing, type Beat } from './work/scene.ts';
import { stand } from './work/task.ts';

const { fire: FIRE } = SPOTS;
/** Everybody who comes to a fire. */
export const NEIGHBOURS: readonly Who[] = ['kamla', 'dharampal', 'salma', 'balli', 'pooja', 'munni', 'bimla', 'lalit', 'yusuf', 'girdhari', 'harpal', 'phoolwati'];
/** In front of the fire, where both villages can see them. */
const COUPLE = { salma: { x: 298, y: 745 }, balli: { x: 327, y: 745 } } as const;

/** Three evenings of getting ready, and what each of them asks of his hands. */
const PREPARING = [
  { label: 'Carry the chairs · an hour', says: 'Two hundred chairs. From the school, the council and one from a dentist. Nobody knows about the dentist.', work: { verb: 'turns', count: 16 } },
  { label: 'Hang the lights with Pooja · an hour', says: 'Higher. No, your higher, not my higher. Good. Now it looks as if somebody is happy here.', work: { verb: 'balance', seconds: 10 } },
  { label: 'Taste the food, professionally · an hour', says: 'More salt, says Yusuf. Less, says Girdhari. They have cooked together for forty years, and it has always been perfect.', work: { verb: 'calls', count: 7 } },
] as const;

/** What the evening is worth to somebody who was there for all of it, and to somebody who had to be somewhere else. */
const STAYED = {
  minutes: 180, effects: { fun: 40, mood: 'happy', energy: -10, xp: { charm: 60 } },
  about: 'He still asks her the way to Jaipur. She still gives it to him wrong.', thinks: 'I built a house so that I could be alone in it. That went well.',
} as const;
const SLIPPED_AWAY = {
  minutes: 30, effects: { fun: 6 },
  about: 'You were seen leaving by nine hundred people. Phoolwati has told the well.', thinks: 'I left in the middle. I could hear the drum all the way down the lane, and it did not stop for me.',
} as const;

/** The wedding at his farm. Answers whether tonight is the night. */
export function salmaAndBalli(land: Land, fire: Bonfire): (state: SimState) => boolean {
  const { world, folk, works, hands, talk } = land;
  const step = (state: SimState): number => farmOf(state).house.wedding;
  const tonight = (state: SimState): boolean =>
    step(state) === WEDDING.ready && mine(state) && state.minuteOfDay >= WEDDING.from && state.minuteOfDay < WEDDING.until && !didToday(state, 'prepared');

  function prepare(by: Figure): void {
    const { work, says } = PREPARING[step(world.state)];
    hands.start({
      work,
      done: () => {
        world.apply(state => did(patchPart(applyEffects(advanceMinutes(state, 60), { fun: 6, energy: -5 }), 'house', { wedding: farmOf(state).house.wedding + 1 }), 'prepared'));
        talk.say(by, says);
        if (step(world.state) === WEDDING.ready) world.toast('Everything is ready', { text: 'The wedding is at your farm, any evening from tomorrow, after 5.', tone: 'gold' });
      },
    });
  }

  talk.offer({
    who: 'salma', first: true, icon: 'bulbs', label: state => PREPARING[step(state)]?.label ?? '', says: 'There you are. I have a list, and you are on it five times.',
    when: state => weddingAsked(state) && step(state) < WEDDING.ready && !didToday(state, 'prepared') && knownOf(state, 'salma').chapterOn !== state.day, run: prepare,
  });
  spot(land, 'wedding', { x: FIRE.x, y: FIRE.y + 12 }, 28, () => tonight(world.state) ? 'Begin the wedding' : null, celebrate);

  /** Marigolds, thrown by people who have been saving them since the morning. */
  function petals(): () => void {
    const { x, y } = place(FIRE);
    const falling = world.scene.add.particles(x, y - 70, FLAT, {
      frame: 'seed:0', x: { min: -70, max: 70 }, speedX: { min: -14, max: 14 }, speedY: { min: 16, max: 34 }, lifespan: 2600, frequency: 45,
      tint: [0xff9a2a, 0xffd24a, 0xe0608a], alpha: { start: 1, end: 0 },
    }).setDepth(DEPTH_AIR);
    return () => falling.destroy();
  }

  function celebrate(): void {
    const others = NEIGHBOURS.filter(id => id !== 'salma' && id !== 'balli');
    const people = fire.gather(others);
    const couple = [folk.borrow('salma').put(COUPLE.salma).stand(null, 'right'), folk.borrow('balli').put(COUPLE.balli).stand(null, 'left')];
    let sweep = (): void => {};
    fire.light(true);
    stand(world, fire.me, { x: 0, y: -1 });
    works.start(playing(world, {
      title: 'Salma and Balli', leave: 'Esc to slip away early',
      beats: vows(people, couple, () => { sweep = petals(); }),
      end: seen => {
        sweep();
        for (const id of [...others, 'salma', 'balli'] as const) folk.giveBack(id);
        fire.light(false);
        marry(seen);
      },
    }));
  }

  function vows(people: readonly Figure[], couple: readonly Figure[], shower: () => void): Beat[] {
    const say = (who: Who, words: string): void => world.shout(words, folk.find(who).image, villager(who).name, 4200);
    return [
      [0.6, () => say('bimla', 'Nine hundred people, two villages, one road. Everybody came by the road. I only mention it.')],
      [4.4, () => say('balli', 'I had written something. Then I lost the delivery note. It said that I know the way now.')],
      [4.4, () => say('salma', 'Straight on. It was always straight on, you donkey.')],
      [4, () => { world.audio.cue('dhol', { volume: 0.25 }); shower(); for (const figure of people) figure.stand(POSE.cheer); }],
      [2.4, () => say('phoolwati', 'I told the well this morning. It was very pleased.')],
      [4.2, () => { for (const figure of [...people, ...couple]) figure.stand(POSE.clap); say('munni', 'I counted the lights. Four hundred and six. One is broken. I have not written it down.'); }],
      [4.6, () => {}],
    ];
  }

  /** They get married whether he stays or not. The evening is only as good as the part of it that he saw. */
  function marry(seen: boolean): void {
    const { minutes, effects, about, thinks } = seen ? STAYED : SLIPPED_AWAY;
    world.pass(state => patchPart(applyEffects(advanceMinutes(state, minutes), effects), 'house', { wedding: 4, weddingOn: state.day }), () => {
      folk.settle();
      world.toast('Salma and Balli are married', { text: about, tone: seen ? 'gold' : 'info' });
      world.speak(thinks, 5200);
    });
  }

  return tonight;
}
