import { OUTFITS } from '../../config.ts';
import { shade, type Kit } from '../../art/cricket/figure.ts';
import type { BuildId } from '../../life/body.ts';
import { HAIR_COLORS, HEIGHTS, SHIRTS, SKINS } from '../../life/look.ts';
import type { SimState } from '../../types.ts';
import type { Contest } from './contest.ts';
import { LANE_NINE } from './players.ts';
import type { Dressed } from './troupe.ts';

const COACH = LANE_NINE[2].kit;

/** Who is standing where for the next ball, by what they wear. */
export function dressed(contest: Contest, hero: Kit): Dressed {
  const { usBatting, side, us, striker, partner, options } = contest;
  const ours = us.map(({ kit, name }) => name === us[0].name ? hero : kit);
  const kitOf = (name: string): Kit => usBatting ? ours[us.findIndex(player => player.name === name)] : side.batters.find(player => player.name === name)!.kit;
  const alone = options.mode === 'practice';
  const theirs = alone ? LANE_NINE.slice(3).map(({ kit }) => kit) : side.batters.map(({ kit }) => kit);
  const bowler = !usBatting ? hero : alone ? COACH : contest.attack.kit;
  const inField = usBatting ? theirs.filter(kit => kit !== bowler) : ours.slice(1);
  return { batter: kitOf(striker.name), partner: partner && kitOf(partner.name), bowler, fielders: inField };
}

const WIDTHS: Record<BuildId, number> = { lean: 0.9, regular: 1, fit: 1, athletic: 1.08, soft: 1.12, sturdy: 1.18, powerful: 1.24, big: 1.32 };

/** The player as he left the house, with a number on his back. */
export function heroKit({ outfit, life: { body: { look, build } } }: SimState): Kit {
  const { pants } = OUTFITS[outfit];
  const hair = HAIR_COLORS[look.hairColor].color;
  return {
    ...LANE_NINE[0].kit, pants, hair, skin: SKINS[look.skin], tall: HEIGHTS[look.height].px / 22, wide: WIDTHS[build],
    shirt: outfit === 'casual' ? SHIRTS[look.shirt].color : OUTFITS[outfit].shirt, wear: outfit === 'kurta' ? 'kurta' : 'trousers',
    longHair: look.hair === 'long', turban: look.hair === 'turban' ? shade(SHIRTS[look.shirt].color, -30) : undefined,
    glasses: look.glasses !== 'none', moustache: look.face === 'moustache' || look.face === 'handlebar', beard: look.face === 'beard' || look.face === 'full' ? hair : undefined,
  };
}
