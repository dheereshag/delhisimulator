import { rupees } from '../../format.ts';
import { OPENING, PRACTICE } from '../../life/stall/gear.ts';
import { beginHelping, HELP, helpedToday, practised, settleHelp } from '../../life/stall/owner.ts';
import { patchStall, stallOf } from '../../life/stall/trade.ts';
import { friendOf } from '../../life/social.ts';
import { stat } from '../../life/stats.ts';
import type { SimState } from '../../types.ts';
import type { Point, World } from '../world.ts';
import { outcomeOf, raghuRush } from './shift.ts';
import { SITES } from './sites.ts';

/** Behind the kettle, and where he puts a new pair of hands. */
const HEAD: Point = { x: 744, y: 322 };
export const APRON: Point = { x: 742, y: 336 };
const HOURS = [8, 21] as const;
const CALLS = 110;
const TIRED = 12;

const VERDICTS = [
  'Good. Nobody died, and most of them drank.',
  'Not bad. The kettle likes you. The kettle does not like many people.',
  'Look at that. They are smiling at me as if I had done it.',
  'I have done this for nineteen years. Do not come back tomorrow. I am joking. Come back tomorrow.',
] as const;
const IDLE = 'You stood there beautifully. The whole queue looked at you and went to work thirsty. Tomorrow, with the kettle.';
const LEFT = 'Go, go. The chai and I have been alone before.';
const TOLD = 'pitch';
const CALLED = 'called';

/** Raghu, who has one stove, two hands and forty customers. */
export class Raghu {
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
    this.point();
  }

  private get here(): boolean {
    const { minuteOfDay } = this.world.state;
    return minuteOfDay >= HOURS[0] * 60 && minuteOfDay < HOURS[1] * 60;
  }

  /** He shouts for help once and never again, to anybody he knows who has never poured. */
  update(): void {
    const { state, player, free } = this.world;
    if (heard(state, CALLED) || !free || !this.here || state.riding || state.zone !== 'street' || !friendOf(state, 'chai_tapri').met) return;
    if (stat(state, 'rushes') > 0 || Math.hypot(player.x - HEAD.x, player.y - HEAD.y) > CALLS) return;
    this.world.apply(note(CALLED));
    this.world.shout('You there, with the two hands! Stand here beside me and pour. I pay for it.', HEAD, 'Raghu', 4200);
  }

  /** Asked for at the counter, between a tea and a samosa. */
  ask(): void {
    const { state } = this.world;
    if (!this.here) return this.world.speak('"The rush has gone home. It comes back at eight in the morning, whether I am ready or not."', 3200);
    const again = helpedToday(state);
    const tired = state.life.needs.energy < TIRED;
    const rush = again ? 'Once more, for the love of it · 45 min' : `Help with the rush · ${rupees(HELP.least)} to ${rupees(HELP.most)} · 45 min`;
    this.world.menu({
      title: again ? '“One paid rush a day. That is the rule of the tin. Nobody has told the customers.”' : '“One stove, two hands, forty people. Will you pour?”',
      options: [
        { id: 'rush', label: tired ? `${rush} · too tired` : rush, icon: 'tea', disabled: tired },
        ...(stallOf(state).owned ? [] : [{ id: 'own', label: 'Ask about a stall of your own', icon: 'stall-cart' as const }]),
      ],
    }, id => id === 'rush' ? this.help(!again) : this.advise(), { cancel: 'Not now' });
  }

  private help(paid: boolean): void {
    const { world } = this;
    const setup = raghuRush(world.state);
    if (paid) world.apply(beginHelping);
    world.play('rush', { ...setup }, (result) => {
      const outcome = outcomeOf(result);
      const before = world.state.balanceInr;
      world.apply(state => settleHelp(state, outcome, paid));
      const earned = world.state.balanceInr - before;
      if (earned > 0) {
        world.audio.play('cash');
        world.float(`+${rupees(earned)}`, 'good');
      }
      if (!outcome.finished) return world.speak(`"${LEFT}"`, 3000);
      if (!outcome.cups) return world.speak(`"${IDLE}"`, 4600);
      if (this.recommend()) return;
      world.speak(`"${VERDICTS[outcome.stars]}"`, 3600);
    });
  }

  /** The first time he has seen enough. */
  private recommend(): boolean {
    const { world } = this;
    const { owned, told } = stallOf(world.state);
    if (owned || told.includes(TOLD) || !practised(world.state)) return false;
    world.apply(state => patchStall(state, { told: [...told, TOLD] }));
    world.speak('"There is an empty pitch by the bus stop. My cousin had it. He pours like a man with a train to catch. You do not."', 6500);
    this.point();
    return true;
  }

  private advise(): void {
    const { state } = this.world;
    const left = PRACTICE - stat(state, 'rushes');
    if (left > 0) return this.world.speak(`"Pour ${left === 1 ? 'one more rush' : `${left} more rushes`} with me first. Then we talk about it, sitting down."`, 4200);
    if (this.recommend()) return;
    this.world.speak(`"By the bus stop, where it says To let. ${rupees(OPENING)}, and that is with the cart. Charge less than you want and more than you dare."`, 5200);
  }

  /** The way to the empty pitch, until he owns something. */
  point(): void {
    const { state } = this.world;
    this.world.track('stall:pitch', wantsPitch(state) ? {
      title: 'A tea stall of your own', detail: state.balanceInr >= OPENING ? 'Read the board by the bus stop' : `${rupees(OPENING)}. You have ${rupees(Math.max(0, state.balanceInr))}`,
      progress: Math.min(1, Math.max(0, state.balanceInr / OPENING)), icon: 'stall-cart', target: SITES.market.at, order: 26,
    } : null);
  }
}

const heard = (state: SimState, id: string): boolean => stallOf(state).told.includes(id);
const note = (id: string) => (state: SimState): SimState => heard(state, id) ? state : patchStall(state, { told: [...stallOf(state).told, id] });

const wantsPitch = (state: SimState): boolean => !stallOf(state).owned && stallOf(state).told.includes(TOLD);
