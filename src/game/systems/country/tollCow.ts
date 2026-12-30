import { applyEffects, type Effects } from '../../life/effects.ts';
import { did, didToday, everDid, farmOf } from '../../life/farm.ts';
import { dayRoll } from '../../weather.ts';
import type { SimState } from '../../types.ts';
import { Figure } from './figure.ts';
import type { Land, Part } from './land.ts';

const [LANE, GRAZE] = [{ x: 706, y: 118 }, { x: 706, y: 208 }] as const;
const [FROM, UNTIL] = [8 * 60, 18 * 60] as const;
/** The first ride out is for the view. Once he has met her, she has other plans on most days. */
const OFTEN = 0.35;
/** She hears a horn from this far, and takes it personally after this many. */
const [EARSHOT, HORNS] = [320, 4] as const;

const beenHere = (state: SimState): boolean => farmOf(state).cameOn > 0 && farmOf(state).cameOn < state.day;
const working = (state: SimState): boolean =>
  beenHere(state) && state.minuteOfDay > FROM && state.minuteOfDay < UNTIL && (!everDid(state, 'cow') || didToday(state, 'cow') || dayRoll(state.day, 2410) < OFTEN);

/** A cow in the fast lane. Eleven trucks have tried. */
export function tollCow({ world, hands }: Land): Part {
  const cow = new Figure(world, 'cow-white', LANE, { beast: true, facing: 'right' });
  let horns = 0;

  const blocking = (): boolean => cow.visible && !didToday(world.state, 'cow') && !cow.walking;

  function move(effects: Effects, says: string): void {
    world.apply(state => did(applyEffects(state, effects), 'cow'));
    cow.go(GRAZE, 26, () => cow.stand(2));
    world.speak(says, 3800);
  }

  const reason = (): void => hands.start({ work: { verb: 'calls', count: 4 }, done: how => {
    if (how === 'spoilt') return world.speak('She has heard better arguments, from trucks.', 2800);
    world.audio.cue('applause', { volume: 0.12 });
    move({ fun: 8, xp: { charm: 8 } }, 'Every truck blew its horn for me. I think it was gratitude.');
  } });
  world.addSpot({ id: 'country-cow', at: cow.image, radius: 30, prompt: () => blocking() && !world.state.riding ? 'Reason with the cow' : null, use: reason });

  function onHorn(): void {
    const { player } = world;
    if (!blocking() || Math.hypot(player.x - cow.image.x, player.y - cow.image.y) > EARSHOT) return;
    if (++horns < HORNS) return world.float(['She has heard it', 'She has heard that one too', 'She is thinking'][horns - 1], 'info');
    horns = 0;
    world.audio.cue('moo', { volume: 0.2 });
    move({ fun: 2 }, 'She left. It was not the horn. She would like that to be clear.');
  }
  world.scene.events.on('ride:horn', onHorn);

  function refresh(): void {
    const { state } = world;
    cow.show(working(state));
    if (!cow.walking) cow.put(didToday(state, 'cow') ? GRAZE : LANE).stand(2);
  }

  refresh();
  return {
    refresh,
    update: dt => cow.update(dt),
    inTheWay: () => cow.visible && (!didToday(world.state, 'cow') || cow.walking) ? [cow.image] : [],
    destroy: () => void world.scene.events.off('ride:horn', onHorn),
  };
}
