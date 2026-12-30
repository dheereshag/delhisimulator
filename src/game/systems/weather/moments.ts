import { cureCold, DRENCHED, hasCold, morningNotice, outdoors, tookMedicine } from '../../comfort.ts';
import { patchLife } from '../../life/index.ts';
import { onTrip } from '../../life/journey.ts';
import { changeNeeds } from '../../life/needs.ts';
import { connected } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { powerCut, raining } from '../../weather.ts';
import type { World } from '../world.ts';
import { overheadAt, stageAt } from '../../places.ts';
import type { Climate, Part } from './climate.ts';
import { between } from './flock.ts';

const pick = (lines: readonly string[]): string => lines[Math.floor(Math.random() * lines.length)];

const SUNSET_LINES = [
  'All that smoke, and it still knows how to leave a room.',
  'Nobody honked for four whole seconds. I counted.',
  'Free show. Every evening. And I keep walking past it.',
  'Somewhere Mum is looking at the same sun and asking if I have eaten.',
  'I came here to become somebody. This is also fine.',
  'It does this whether or not anybody looks. I like that about it.',
];
const SOAKED_LINES = [
  'I am now sixty per cent water. No, more.',
  'Shoes: full. Phone: in my armpit. Dignity: downstream.',
  'Even my wallet is wet, and there was nothing in it.',
  'Aunty will say something about the floor. She will be right.',
];
const FIRST_DROPS = [
  'That smell. Wet dust and hot road. If they bottled it I would buy it.',
  'Rain. Everyone is running. Why am I smiling?',
  'Every tin roof in the street just started playing the drums.',
  'At home Guddi would already be out in it, with no shoes on.',
];
const SNEEZES = [
  'Aa-chhoo. Sorry. Aa-CHHOO.', 'My nose has opened a second branch.', 'Sniff. Aunty would say: this is what comes of wet hair.',
  'Three sneezes. The man at the tea stall has started keeping score.',
];
const DARK_LINES = [
  'The whole street just went out. Listen. Generators, and a hundred windows shouting the same word.',
  'Power cut. For ten seconds you can see how dark a city really is. Then come the candles.',
];

const SUNSET = { from: 17 * 60 + 32, to: 18 * 60 + 22, watch: 4 } as const;

/** Small things that happen because of the weather, each at its own moment and never over a menu. */
export class Moments implements Part {
  private readonly world: World;
  private stoodFor = 0;
  private sneezeIn = 30;
  /** Waiting for a quiet moment to be said. */
  private untold: (() => void) | null = null;
  private smelledOn = 0;
  private hinted = false;

  constructor(world: World) {
    this.world = world;
    if (world.state.minuteOfDay <= 7 * 60 + 5 && !this.abroad) this.greet();
  }

  /** In another country Delhi's weather is somebody else's news. */
  private get abroad(): boolean {
    const { x, y } = this.world.player;
    return overheadAt(x, y) === 'elsewhere' || onTrip(this.world.state);
  }

  /** What changed while the clock moved. Nobody notices the lights flicker in a night's sleep, which is a `jump`. */
  time(before: SimState, jump: boolean): void {
    if (this.abroad) return;
    const { state } = this.world;
    const morning = state.minuteOfDay >= 7 * 60 && state.minuteOfDay < 12 * 60;
    if (morning && (before.day !== state.day || before.minuteOfDay < 7 * 60)) this.greet();
    const dark = powerCut(state.day, state.minuteOfDay);
    if (dark !== powerCut(before.day, before.minuteOfDay) && connected(state) && (dark || !jump)) this.power(dark);
    if (hasCold(state) && tookMedicine(before, state)) this.recover();
    const { soaked } = state.life.comfort;
    if (soaked >= DRENCHED && before.life.comfort.soaked < DRENCHED) this.untold = () => this.world.speak(pick(SOAKED_LINES), 3000);
    if (outdoors(state) && raining(state.day, state.minuteOfDay) && !raining(before.day, before.minuteOfDay)) this.firstDrops();
  }

  private greet(): void {
    const notice = morningNotice(this.world.state);
    if (notice) this.untold = () => this.world.toast(notice.title, { text: notice.text, icon: notice.icon, tone: 'info' });
  }

  private recover(): void {
    this.world.apply(cureCold);
    this.untold = () => this.world.speak('I can smell things again. In Delhi that is not entirely a cure.', 3400);
  }

  private power(dark: boolean): void {
    if (!dark) return void this.world.toast('The power is back', { text: 'The whole street cheered. Nobody knows whom.', icon: 'power', tone: 'good' });
    this.world.audio.cue('clank', { volume: 0.06 });
    this.untold = () => this.world.speak(pick(DARK_LINES), 3600);
  }

  /** Once a day. The first rain of the year deserves to be noticed. */
  private firstDrops(): void {
    if (this.smelledOn === this.world.state.day) return;
    this.smelledOn = this.world.state.day;
    this.untold = () => {
      this.world.apply(state => changeNeeds(state, { fun: 3 }));
      this.world.speak(pick(FIRST_DROPS), 3400);
    };
  }

  update(dt: number, climate: Climate): void {
    const { world } = this;
    if (!world.free || world.state.speech) return;
    const { untold } = this;
    if (untold) {
      this.untold = null;
      return untold();
    }
    this.sniffle(dt);
    this.watchSunset(dt, climate);
  }

  private sniffle(dt: number): void {
    if (!hasCold(this.world.state)) return;
    this.sneezeIn -= dt;
    if (this.sneezeIn > 0) return;
    this.sneezeIn = between(70, 150);
    this.world.speak(pick(SNEEZES), 2200);
  }

  /** Until he has done it once, somebody has to say that it can be done. */
  private hint(): void {
    if (this.hinted) return;
    this.hinted = true;
    this.world.speak('Look at that light. I could stand still for a second.', 3000);
  }

  /** Standing still while the light goes is worth as much as a samosa. More on the roof. */
  private watchSunset(dt: number, { light, outdoors }: Climate): void {
    const { state, player, speed } = this.world;
    const { minuteOfDay, day, life: { comfort } } = state;
    const showing = outdoors && light.gold > 0.12 && minuteOfDay >= SUNSET.from && minuteOfDay <= SUNSET.to && comfort.sunsetDay !== day;
    if (showing && !comfort.sunsetDay && !state.riding) this.hint();
    const still = Math.abs(speed) < 1 && player.body!.velocity.length() < 1;
    this.stoodFor = showing && still ? this.stoodFor + dt : 0;
    if (this.stoodFor < SUNSET.watch) return;
    const fun = stageAt(player.x, player.y) ? 14 : 9;
    this.world.apply(before => changeNeeds(patchLife(before, 'comfort', { sunsetDay: before.day }), { fun }));
    this.world.float(`Fun +${fun}`, 'gold');
    this.world.speak(pick(SUNSET_LINES), 4200);
  }
}
