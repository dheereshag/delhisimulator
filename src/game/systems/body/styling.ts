import type { IconId } from '../../art/icons.ts';
import type { MirrorId } from '../../art/mirror.ts';
import { SHOP_HOURS } from '../../config.ts';
import { alterClothes, faceOf, figureOf, letGrow, loose, restyle, TAILOR, tight, type Figure } from '../../life/body.ts';
import { FACES, GLASSES, HAIR, HAIR_COLORS, ids, SHIRTS, type FaceId, type GlassesId, type HairId, type Look } from '../../life/look.ts';
import { money } from '../../life/effects.ts';
import { ownsShirt } from '../../life/treats/bazaar.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { Menu, SimState } from '../../types.ts';
import type { World } from '../world.ts';
import { CUT, MIRROR, MIRROR_AT_NIGHT, SHAVED } from './lines.ts';
import { Closeup, glassOf } from './mirror.ts';

/** Something he can try on. The mirror shows it while it is highlighted. */
interface Style { id: string; label: string; icon: IconId; try?: Partial<Look>; pick: () => void }

/** What can be cut out of each beard. */
const SHORTER: Record<FaceId, readonly FaceId[]> = {
  clean: [], stubble: ['clean'], moustache: ['clean'], handlebar: ['clean', 'moustache'],
  beard: ['clean', 'stubble', 'moustache'], full: ['clean', 'stubble', 'moustache', 'handlebar', 'beard'],
};
const SHAVING: Partial<Record<FaceId, { label: string; minutes: number }>> = {
  clean: { label: 'Shave it all off', minutes: 5 },
  stubble: { label: 'Trim it to stubble', minutes: 4 },
  moustache: { label: 'Leave a moustache', minutes: 7 },
  handlebar: { label: 'Leave a grand moustache', minutes: 18 },
  beard: { label: 'Trim it short', minutes: 6 },
};
const isDark = ({ minuteOfDay }: SimState): boolean => minuteOfDay < 6 * 60 || minuteOfDay >= 19 * 60;
/** Pixels between his feet and the bottom of the large mirror. */
const OVERHEAD = 34;
/** Beside the tailor's door, where he measures people. */
const COUNTER = { x: 1531, y: 312 } as const;

/** The mirror at home, the barber's chair and the tailor's tape: everywhere his looks are his own business. */
export function createStyling(world: World) {
  let closeup: Closeup;
  let styles: Style[] = [];
  /** The menu those belong to. Another one may open on top of it. */
  let asked: Menu | null = null;
  let inChair = false;

  function offer(id: MirrorId, title: string, options: Style[], cancel: string, onCancel?: () => void): void {
    styles = options;
    closeup.open(id, figureOf(world.state), { x: world.player.x, y: world.player.y - OVERHEAD });
    world.menu({ title, options: options.map(({ id, label, icon }) => ({ id, label, icon })) },
      chosen => options.find(({ id }) => id === chosen)!.pick(), { cancel, onCancel });
    asked = world.state.menu;
  }

  function trying(change: Partial<Look> = {}): Figure {
    const figure = figureOf(world.state);
    return { ...figure, look: { ...figure.look, ...change }, outfit: change.shirt === undefined ? figure.outfit : 'casual' };
  }

  // --- At home ---

  function shave(face: FaceId, minutes: number): void {
    world.apply(state => restyle(advanceMinutes(state, minutes), { face }));
    world.audio.cue('tap');
    world.speak(SHAVED[face]);
  }

  function beardOptions(state: SimState): Style[] {
    const face = faceOf(state);
    const options = SHORTER[face].map((id): Style => {
      const { label, minutes } = SHAVING[id]!;
      return { id, label: `${label} · ${minutes} min`, icon: 'razor', try: { face: id }, pick: () => shave(id, minutes) };
    });
    if (state.life.body.unshaven) options.push({ id: 'stop', label: `Keep it at this · ${FACES[face]}`, icon: 'hair', pick: () => shave(face, 2) });
    else if (face !== 'full') options.push({ id: 'grow', label: 'Stop shaving and see what happens', icon: 'hair', pick: grow });
    return options;
  }

  function grow(): void {
    world.apply(letGrow);
    world.speak('I give it two weeks. My chin has other plans.');
  }

  function tryOn(title: string, options: Style[]): () => void {
    return () => offer('home', title, options, 'Leave it as it is', lookInMirror);
  }

  const wearing = (change: Partial<Look>): () => void => () => {
    world.apply(state => restyle(state, change));
    lookInMirror();
  };

  const glasses = (current: GlassesId): Style[] => ids(GLASSES).filter(id => id !== current).map(id =>
    ({ id, label: id === 'none' ? 'No glasses' : GLASSES[id], icon: 'glasses', try: { glasses: id }, pick: wearing({ glasses: id }) }));

  const shirts = (current: number): Style[] => SHIRTS.map(({ label }, shirt): Style =>
    ({ id: 'shirt-' + shirt, label, icon: `shirt-${shirt}` as IconId, try: { shirt }, pick: wearing({ shirt }) })).filter((_, shirt) => shirt !== current && ownsShirt(world.state, shirt));

  function lookInMirror(): void {
    const { state } = world;
    const { look } = state.life.body;
    const thoughts = isDark(state) ? MIRROR_AT_NIGHT : MIRROR;
    offer('home', thoughts[state.day % thoughts.length], [
      ...beardOptions(state),
      { id: 'glasses', label: 'Glasses', icon: 'glasses', pick: tryOn('Which ones see better?', glasses(look.glasses)) },
      { id: 'shirt', label: 'T-shirts', icon: 'shirt', pick: tryOn('So many colours, one cut.', shirts(look.shirt)) },
    ], 'That will do');
  }

  // --- The barber ---

  function cut(hair: HairId): void {
    world.apply(state => restyle(state, { hair }));
    world.audio.cue('tap');
    world.speak(CUT[hair], 3600);
  }

  function colour(hairColor: number): void {
    world.apply(state => restyle(advanceMinutes(state, 20), { hairColor }));
    world.speak('"Twenty minutes. Don’t touch it, don’t sweat, don’t think."', 3600);
  }

  const dyes = (current: number): Style[] => HAIR_COLORS.map(({ label }, hairColor): Style =>
    ({ id: 'dye-' + hairColor, label: `${label} · 20 min`, icon: `dye-${hairColor}` as IconId, try: { hairColor }, pick: () => colour(hairColor) })).filter((_, i) => i !== current);

  function sitDown(): void {
    const { hair, hairColor } = world.state.life.body.look;
    const hidden = (hair === 'bald' || hair === 'turban') && faceOf(world.state) === 'clean';
    const cuts = ids(HAIR).filter(id => id !== hair).map((id): Style =>
      ({ id, label: HAIR[id], icon: 'scissors', try: { hair: id }, pick: () => cut(id) }));
    const dye: Style = { id: 'dye', label: 'Leave the cut, change the colour', icon: 'hair', pick: () => offer('barber', '"What colour is it today?"', dyes(hairColor), 'My own colour is fine') };
    offer('barber', '"Same as always, or shall we live a little?"', hidden ? cuts : [...cuts, dye], `Same as always · ${HAIR[hair]}`, () => world.speak('"Same face, new confidence. Next!"', 3000));
  }

  // --- The tailor ---

  const openNow = ({ minuteOfDay }: SimState): boolean => minuteOfDay >= SHOP_HOURS.open && minuteOfDay < SHOP_HOURS.close;
  const misfit = (state: SimState): boolean => tight(state) || loose(state) || state.life.body.popped;

  function alter(): void {
    if (world.state.balanceInr < TAILOR.price) return world.speak('"Cloth is patient. Come back with sixty rupees."', 3200);
    const wide = tight(world.state);
    world.apply(state => alterClothes(advanceMinutes(money(state, -TAILOR.price), TAILOR.minutes)));
    world.audio.cue('coin');
    world.float(`−₹${TAILOR.price}`, 'bad');
    world.speak(wide ? '"Two fingers of room. Cloth should follow a man, not hold him."' : '"There. Now the shirt knows where you end."', 3800);
  }

  return {
    create(): void {
      closeup = new Closeup(world.scene);
      world.addSpot({ id: 'mirror', prompt: 'Look in the mirror', radius: 13, at: { x: glassOf(world).x + glassOf(world).w / 2, y: glassOf(world).y + 41 }, use: lookInMirror });
      world.addSpot({
        id: 'tailor-fit', radius: 18, at: COUNTER, speaker: 'Tailor', use: alter,
        prompt: () => misfit(world.state) && openNow(world.state) ? `Have your clothes altered · ₹${TAILOR.price} · ${TAILOR.minutes} min` : null,
      });
    },
    /** The large mirror hangs there as long as there is something to choose. */
    update(): void {
      if (inChair && world.free) {
        inChair = false;
        sitDown();
      }
      const { menu, menuIndex } = world.state;
      const style = menu && styles.find(({ id }) => id === menu.options[menuIndex]?.id);
      if (!menu || menu !== asked) {
        closeup.close();
        styles = [];
      } else if (styles.length) {
        closeup.show(trying(style?.try));
      }
    },
    /** He has just paid for a haircut, so somebody should ask which one. */
    time(before: SimState): void {
      const { state } = world;
      if ((before.stock.salon.haircut ?? 0) > (state.stock.salon.haircut ?? 0) && before.day === state.day) inChair = true;
    },
  };
}
