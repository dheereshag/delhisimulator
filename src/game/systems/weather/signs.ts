import type { Tracked } from '../../bridge.ts';
import { DRENCHED, hasCold, outdoors, strain } from '../../comfort.ts';
import { overheadAt } from '../../places.ts';
import { connected, formatClock, hasPower } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { powerCutOn, temperatureAt } from '../../weather.ts';
import type { World } from '../world.ts';

interface Sign {
  /** `shown` keeps a sign from flickering when it is close to its limit. */
  when: (state: SimState, shown: boolean) => boolean;
  item: (state: SimState) => Tracked;
}

const SHOWS_FROM = 0.3;

/** Most urgent first. The second line has room for about thirty letters. */
const SIGNS: readonly Sign[] = [
  {
    when: (state, shown) => state.life.comfort.soaked > (shown ? 25 : DRENCHED),
    item: ({ life: { comfort }, zone }) => ({
      title: 'Soaked through', icon: 'rain', tone: 'info', progress: comfort.soaked / 100,
      detail: zone === 'room' ? 'The fan dries you twice as fast' : 'Find a roof, then dry at home',
    }),
  },
  {
    when: state => connected(state) && !hasPower(state),
    item: (state) => {
      const { from, length } = powerCutOn(state.day)!;
      return { title: 'Power cut', icon: 'power', tone: 'info', detail: `Back by ${formatClock(Math.ceil((from + length) / 15) * 15)}, they say` };
    },
  },
  {
    when: (state, shown) => outdoors(state) && temperatureAt(state.day, state.minuteOfDay) > 35 && strain(state) > (shown ? SHOWS_FROM - 0.1 : SHOWS_FROM),
    item: state => ({
      title: `${temperatureAt(state.day, state.minuteOfDay)}°C in the open`, icon: 'heat', tone: 'bad', detail: 'Shade, a cap or a cold drink',
    }),
  },
  {
    when: hasCold,
    item: () => ({ title: 'You have a cold', icon: 'sneeze', tone: 'bad', detail: 'Medicine, or a ginger brew' }),
  },
];

/** One line on the screen for whatever the weather is doing to him right now. */
export class Signs {
  private readonly world: World;
  private shown: Sign | undefined;

  constructor(world: World) {
    this.world = world;
  }

  time(): void {
    const { state, player } = this.world;
    const abroad = overheadAt(player.x, player.y) === 'elsewhere';
    const sign = abroad ? undefined : SIGNS.find(({ when }) => when(state, this.shown?.when === when));
    if (sign || this.shown) this.world.track('weather', sign ? { order: 5, standing: true, ...sign.item(state) } : null);
    this.shown = sign;
  }
}
