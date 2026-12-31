import { ACRE_IDS, ACRES, type AcreId } from '../../../art/country/acres.ts';
import { place } from '../../../art/country/plan.ts';
import { GOODS } from '../goods.ts';
import { rupees } from '../../../format.ts';
import { fieldsOf, holds } from '../../../life/farm.ts';
import { fieldName } from '../../../life/farm/acres.ts';
import { buyGear, gearOf, GOAL_WORDS, GOALS, leaveOn, priceOf, pumpOf, rewind, REWIND, round, runDiesel, runElectric, runSolar, stuck, sunLeft, turnDial, wares, type Buy } from '../../../life/farm/gear.ts';
import { feederHours, live, supplyOf, weak } from '../../../life/farm/power.ts';
import { takeTime } from '../../../simulation.ts';
import type { MenuOption } from '../../../types.ts';
import type { World } from '../../world.ts';
import { spot, type Land } from '../land.ts';
import { Rig } from './rig.ts';

/** Seconds that a round takes to watch, and how near he has to be to hear it. */
const SHOW = 11;
const EARSHOT = 260;
/** The box with the dial begins when the power does. */
const NIGHT = { from: 22 * 60, until: 24 * 60 } as const;

/** Sound that follows what is going on in one field. */
const nearTo = ({ player }: World, id: AcreId): boolean => {
  const { x, y } = place(ACRES[id].pump);
  return Math.hypot(player.x - x, player.y - y) < EARSHOT;
};

/** Every pump he has, the shop for the next one, and the nights on which they work without him. */
export class Pumps {
  private readonly rigs: Record<AcreId, Rig>;
  private readonly world: World;
  private hum = 0;

  constructor(private readonly land: Land) {
    this.world = land.world;
    this.rigs = Object.fromEntries(ACRE_IDS.map(id => [id, new Rig(land.world, land.stage, id)])) as Record<AcreId, Rig>;
    for (const id of ACRE_IDS) spot(land, 'pump-' + id, { x: ACRES[id].pump.x, y: ACRES[id].pump.y + 8 }, 24, () => this.prompt(id), () => this.use(id));
  }

  private prompt(id: AcreId): string | null {
    const { state } = this.world;
    if (state.riding || state.pushing || !holds(state, id)) return null;
    const pump = pumpOf(state, id);
    return pump === 'none' ? 'Plan a pump here' : gearOf(state, id).burnt ? 'Look at the motor' : pump === 'solar' ? 'The solar pump' : 'The pump';
  }

  private use(id: AcreId): void {
    this.world.menu({ title: this.title(id), options: this.options(id) }, choice => this.choose(id, choice), { cancel: 'Leave it' });
  }

  private title(id: AcreId): string {
    const { state } = this.world;
    const { burnt } = gearOf(state, id);
    if (burnt) return 'It smells of toast. It was a hundred and sixty volts, and it tried.';
    if (pumpOf(state, id) === 'electric' && !live(state)) return `Power for farms: ${feederHours(state.day)}.`;
    return pumpOf(state, id) === 'none' ? `${fieldName(id)}. There is water forty metres down. Up here there is me.` : `${fieldName(id)}. ${round(state, id).strips.length ? `${Math.round(round(state, id).drawn)} litres would do.` : 'Nothing is thirsty.'}`;
  }

  private options(id: AcreId): MenuOption[] {
    const { state } = this.world;
    const { timer, burnt, goal } = gearOf(state, id);
    const options = burnt ? [] : this.start(id);
    if (burnt) options.push({ id: 'rewind', icon: 'farm-electric', label: `Have the motor wound again · ₹${REWIND}`, disabled: state.balanceInr < REWIND });
    if (timer) options.push({ id: 'dial', icon: 'farm-timer', label: `Turn the dial · now ${GOAL_WORDS[goal as typeof GOALS[number]]}` });
    return [...options, ...wares(state, id).map(what => ({ id: what, icon: GOODS[what].icon, label: `${GOODS[what].name} · ${rupees(priceOf(id, what))} · ${GOODS[what].about}`, disabled: state.balanceInr < priceOf(id, what) }))];
  }

  private start(id: AcreId): MenuOption[] {
    const { state } = this.world;
    const now = round(state, id);
    const [thirsty, liters] = [now.strips.length > 0, `${Math.round(now.drawn)} l`];
    switch (pumpOf(state, id)) {
      case 'solar': return [{ id: 'run', icon: 'farm-canal', label: sunLeft(state) ? 'Let the sun pump · free · 160 l a day' : 'The sun has done its share for today', disabled: !sunLeft(state) || !thirsty }];
      case 'diesel': return [{ id: 'run', icon: 'farm-diesel', label: `Pull the cord · ${liters} · ₹${now.diesel} of diesel · 15 min`, disabled: !thirsty || state.balanceInr < now.diesel }];
      case 'electric': {
        const why = stuck(state, id);
        const free = supplyOf(state) === 'hook';
        if (!why) return [{ id: 'run', icon: 'farm-electric', label: `Switch it on · ${liters} · ${free ? 'nobody is counting' : `${now.units.toFixed(1)} units`} · 10 min`, disabled: !thirsty }];
        const { tonight } = gearOf(state, id);
        return [{ id: 'none', icon: 'farm-electric', label: why, disabled: true }, ...(supplyOf(state) === 'none' ? [] : [{ id: 'tonight', icon: 'farm-electric' as const, label: tonight ? 'Switch it off again for tonight' : 'Leave the switch on for tonight' }])];
      }
      default: return [];
    }
  }

  private choose(id: AcreId, choice: string): void {
    if (choice === 'run') return this.run(id);
    if (choice === 'dial') return this.dial(id);
    if (choice === 'tonight') return this.forTonight(id);
    if (choice === 'rewind') {
      this.world.apply(state => rewind(state, id));
      return this.world.speak('A man took the motor away on a bicycle and brought it back in the afternoon. It is lighter now. So am I.', 4000);
    }
    this.buy(id, choice as Buy);
  }

  private buy(id: AcreId, what: Buy): void {
    const before = this.world.state;
    this.world.apply(state => buyGear(state, id, what));
    if (this.world.state === before) return;
    this.refresh();
    this.world.audio.cue('clank', { volume: 0.2 });
    this.world.toast(`${GOODS[what].name} for ${fieldName(id)}`, { text: what === 'electric' && supplyOf(this.world.state) === 'none' ? 'It needs a line. Ask at the meter pole by the farm gate, or in the Farm app.' : what === 'timer' ? 'Set the dial to what the crop likes. It works at night, if there is power.' : 'Suresh knew a man for it. It is already in the ground.', tone: 'good', icon: GOODS[what].icon });
  }

  private dial(id: AcreId): void {
    this.world.menu({ title: 'How wet should it keep the ground?', options: GOALS.map(goal => ({ id: String(goal), icon: 'farm-timer' as const, label: goal ? `${goal}% · ${GOAL_WORDS[goal].toLowerCase()}` : 'Off' })) }, goal => {
      this.world.apply(state => turnDial(state, id, Number(goal)));
      this.refresh();
      this.world.audio.cue('tick', { volume: 0.2 });
    }, { cancel: 'Leave it' });
  }

  private forTonight(id: AcreId): void {
    this.world.apply(state => leaveOn(state, id, !gearOf(state, id).tonight));
    this.world.speak(gearOf(this.world.state, id).tonight ? 'The switch is on. The power is not. One of us will have to stay up, and it will not be me.' : 'Off. It never noticed.', 3600);
  }

  // --- Running ---

  private run(id: AcreId): void {
    if (pumpOf(this.world.state, id) !== 'diesel') return this.go(id);
    this.land.hands.start({ work: { verb: 'turns', count: 6 }, done: how => how === 'spoilt' ? this.world.speak('It coughed, and looked at me. Slower.', 2600) : this.go(id) });
  }

  private go(id: AcreId): void {
    const kind = pumpOf(this.world.state, id);
    this.rigs[id].run(SHOW);
    this.world.audio.cue(kind === 'diesel' ? 'clank' : 'hum', { volume: 0.16 });
    this.world.apply(state => kind === 'solar' ? runSolar(state) : takeTime(kind === 'diesel' ? runDiesel(state, id) : runElectric(state, id), kind === 'diesel' ? 15 : 10, { fun: 3 }));
    if (gearOf(this.world.state, id).burnt) return this.burn(id);
    this.world.speak(weak(this.world.state.day) && kind === 'electric' && !gearOf(this.world.state, id).stabiliser ? 'It turns, but it is only thinking of turning. Low voltage tonight.' : kind === 'diesel' ? 'It started on the sixth pull and apologised with a cloud.' : kind === 'solar' ? 'It hums when the sun comes out and stops when it goes in. Like me.' : 'One switch. My grandfather carried this on his shoulders.', 3600);
  }

  private burn(id: AcreId): void {
    this.rigs[id].stop();
    this.refresh();
    this.world.audio.cue('sizzle', { volume: 0.25 });
    this.world.toast('The motor has burnt out', { text: `Low voltage. Winding it again costs ₹${REWIND}. A stabiliser would have known.`, tone: 'bad', icon: 'farm-electric' });
  }

  /** In the first hours of the night whatever has a dial or a switch left on is at work, for anybody who is still awake. */
  private atNight(): void {
    const { state } = this.world;
    if (state.minuteOfDay < NIGHT.from || state.minuteOfDay >= NIGHT.until || supplyOf(state) === 'none' || !live(state)) return;
    for (const id of fieldsOf(state)) {
      const { timer, goal, tonight, burnt } = gearOf(state, id);
      if (!burnt && (tonight || (timer && goal > 0)) && round(state, id, tonight ? null : goal / 100).strips.length) this.rigs[id].run(SHOW);
    }
  }

  refresh(): void {
    for (const id of ACRE_IDS) this.rigs[id].refresh();
    this.atNight();
  }

  update(dt: number): void {
    for (const id of ACRE_IDS) this.rigs[id].update(dt);
    if ((this.hum -= dt) > 0) return;
    this.hum = 0.9;
    const loud = ACRE_IDS.find(id => this.rigs[id].running && nearTo(this.world, id));
    if (!loud) return;
    if (gearOf(this.world.state, loud).pump === 'diesel') this.world.audio.cue('tick', { volume: 0.08, rate: 0.5 });
    if (gearOf(this.world.state, loud).spread === 'sprinkler') this.world.audio.cue('spray', { volume: 0.05 });
  }

  leave(): void { for (const id of ACRE_IDS) this.rigs[id].stop(); }
  destroy(): void { for (const id of ACRE_IDS) this.rigs[id].destroy(); }
}
