import type Phaser from 'phaser';
import { POSE } from '../../../art/landmarks/folk.ts';
import { place } from '../../../art/airport/plan.ts';
import { rupees } from '../../../format.ts';
import { affords } from '../../../life/effects.ts';
import { buySim, deliver, forBunty, hasSim, PURSES, SIM, takePurse, type PurseId } from '../../../life/flights/arrival.ts';
import { nameOf } from '../../../life/flights/questions.ts';
import { flightsOf, once } from '../../../life/flights/state.ts';
import { carries, things, visits } from '../../../life/journey.ts';
import type { Country } from '../../../life/papers.ts';
import { advanceMinutes } from '../../../simulation.ts';
import { Clutter } from '../../garage/props.ts';
import { pass, perform, type Line } from '../../office/script.ts';
import type { World } from '../../world.ts';
import { Flyer, prop, says, traveller, type Stage } from '../people.ts';

const BUNTY = 'Cousin Bunty';
const TOUT = 'A man without a taxi licence';

/** Ways from the airport to his own bed, in the order in which they shout. */
export const HOMEWARD = {
  queue: { label: 'The taxi queue', price: 650, minutes: 55, line: 'A hundred people and one man with a whistle. The horns, the diesel, somebody frying something. It is louder than I remembered, and warmer, and it was expecting me.' },
  tout: { label: 'The man who says “my friend”', price: 1300, minutes: 35, line: 'He drove as if we were being filmed. He asked where I had been, and then he told me what it is like there.' },
  scooter: { label: 'Your own scooter, from the car park', price: 0, minutes: 45, line: 'It started at the ninth kick. We were both a little offended, and then we were on the ring road and it was all forgotten.' },
  metro: { label: 'Metro, with the suitcase', price: 90, minutes: 70, line: 'Everybody looked at the suitcase, and then at me, and one lady moved her knees by two centimetres. I was home.' },
} as const;
export type HomewardId = keyof typeof HOMEWARD;
/** Noted when he has left it there himself. */
export const RODE = 'rode:';

/** The last door: money, a telephone card, a cousin with a sign, and air of another temperature. */
export class OutsideRoom implements Stage {
  private readonly clutter: Clutter;
  private readonly people: Flyer[] = [];
  private bunty: Flyer | null = null;
  private sign: Phaser.GameObjects.Image | null = null;

  constructor(private readonly world: World, private readonly where: Country | null, private readonly leave: (way: HomewardId | null) => void) {
    this.clutter = new Clutter(world);
    if (where) this.abroad(where);
    else this.home();
  }

  private window(name: string, x: number): { x: number; y: number } {
    const foot = place({ x, y: 152 });
    this.clutter.image(prop(this.world, name, foot));
    this.clutter.wall(foot.x - 31, foot.y - 14, 62, 14);
    return { x: foot.x, y: foot.y + 9 };
  }

  // --- Over there ---

  private abroad(where: Country): void {
    const { world, clutter } = this;
    clutter.spot({ id: 'fly:money', at: this.window('money', 990), radius: 24, prompt: () => flightsOf(world.state).purse === 'none' ? 'Their money' : null, use: () => this.change() });
    clutter.spot({ id: 'fly:sim', at: this.window('phone', 1070), radius: 24, prompt: () => hasSim(world.state) ? null : `A SIM card · ${rupees(SIM.counter)} · ${SIM.minutes} min`, use: () => this.sim() });
    clutter.spot({ id: 'fly:exit', at: place({ x: 1262, y: 214 }), radius: 30, prompt: `Out into ${nameOf(where)}`, use: () => this.exit() });
    this.meet();
    for (let i = 0; i < 4; i++) this.people.push(new Flyer(world, i % 2 ? 'local' : traveller(i * 5 + 3), place({ x: 1120 + i * 34, y: 270 + (i % 2) * 8 })).face('left'));
  }

  private change(): void {
    const { world } = this;
    world.menu({
      title: 'Three ways to lose a little money. Only one of them smiles.',
      options: (Object.keys(PURSES) as PurseId[]).map(id => {
        const { label, share, fee } = PURSES[id];
        return { id, label: `${label} · −${Math.round(share * 1000) / 10}% on everything${fee ? ` · ${rupees(fee)} now` : ''}`, icon: 'cash' as const, disabled: !affords(world.state, { cash: -fee }) };
      }),
    }, id => {
      world.audio.play('cash');
      world.apply(state => takePurse(state, id as PurseId));
      world.speak(PURSES[id as PurseId].line, 4200);
    });
  }

  private sim(): void {
    const { world } = this;
    if (!affords(world.state, { cash: -SIM.counter })) return world.speak('Then I will simply be unreachable. People used to do this on purpose.');
    pass(world, state => buySim(advanceMinutes(state, SIM.minutes), SIM.counter), () => {
      world.audio.cue('message');
      world.speak('It is on. Nineteen messages from Mum. The first one says “Landed?” and was sent while I was still at security.', 4600);
    });
  }

  /** He has stood there for an hour, and every time somebody else came out. */
  private meet(): void {
    const { world, where, clutter } = this;
    if (!things(world.state).some(({ gift }) => gift === 'bunty')) return;
    const spot = place({ x: 1166, y: 206 });
    this.bunty = new Flyer(world, 'bunty', spot).face('left');
    this.people.push(this.bunty);
    this.sign = clutter.image(prop(world, `sign${visits(world.state, where!) % 3}`, { x: spot.x, y: spot.y - 12 }, spot.y + 1));
    clutter.spot({ id: 'fly:bunty', at: this.bunty, radius: 22, prompt: () => this.waits ? 'A man with a misspelt sign' : null, speaker: BUNTY, use: () => this.hug() });
  }

  private get waits(): boolean {
    return things(this.world.state).some(({ gift }) => gift === 'bunty');
  }

  private hug(): void {
    const { world, bunty } = this;
    if (!bunty) return;
    const say = says(bunty, BUNTY);
    const given = forBunty(world.state);
    const spoilt = !given.length;
    this.sign?.setVisible(false);
    bunty.pose(POSE.cheer);
    const lines: Line[] = spoilt
      ? [say('Aman! That is you? The sign? They only had these letters.'), { text: 'I tell him that his things are seeing the world without me.' }, say('Never mind. I have lived without a pressure cooker for six years. I can do it for two more days.')]
      : [say('Aman! That is you? The sign? They only had these letters.'), ...given.map(({ id }) => say(id === 'cooker' ? 'It is the same one. The same dent. … Give me a second, it is very bright in here.' : 'A real one. Tomorrow at six, behind the car park. We are nine and a wall.')), say('Here, for the petrol and everything. Do not argue. And take my old SIM, I have two.')];
    perform(world, lines, () => {
      const before = world.state.balanceInr;
      world.apply(deliver);
      const got = world.state.balanceInr - before;
      if (got > 0) world.float(`+${rupees(got)}`, 'good');
      bunty.go([place({ x: 1250, y: 200 }), place({ x: 1300, y: 200 })], () => bunty.image.setVisible(false));
    });
  }

  private exit(): void {
    const { world } = this;
    const { purse } = flightsOf(world.state);
    if (purse === 'none') world.apply(state => takePurse(state, 'card'));
    this.leave(null);
  }

  // --- Here ---

  private home(): void {
    const { world, clutter } = this;
    const queue = [0, 1, 2, 3, 4, 5].map(i => new Flyer(world, traveller(i * 5 + world.state.day), place({ x: 1246 - i * 17, y: 250 })).face('right'));
    const family = [['crowd0', 1010, 196], ['crowd12', 1026, 192], ['crowd5', 1018, 206]].map(([look, x, y]) => new Flyer(world, look as 'crowd0', place({ x: Number(x), y: Number(y) })).pose(POSE.cheer));
    const tout = new Flyer(world, 'driver', place({ x: 1100, y: 186 })).face('left');
    this.people.push(...queue, ...family, tout);
    clutter.spot({ id: 'fly:tout', at: tout, radius: 20, prompt: 'My friend, taxi?', speaker: TOUT, use: () => this.choose() });
    clutter.spot({ id: 'fly:exit', at: place({ x: 1262, y: 214 }), radius: 30, prompt: 'Home', use: () => this.choose() });
    clutter.spot({ id: 'fly:family', at: family[0], radius: 18, prompt: 'A family with flowers', use: () => world.speak('Nine people for one small aunt. She has been to Pune.', 3000) });
  }

  private choose(): void {
    const { world } = this;
    const late = world.state.minuteOfDay >= 23 * 60 || world.state.minuteOfDay < 6 * 60;
    const heavy = carries(world.state, 'cooker');
    world.menu({
      title: 'Taxi? Taxi, sir? Good price. Best price. Where from? Welcome home!',
      options: (Object.keys(HOMEWARD) as HomewardId[]).filter(id => id !== 'scooter' || once(world.state, RODE)).map(id => {
        const { label, price, minutes } = HOMEWARD[id];
        const closed = id === 'metro' && late;
        return { id, label: `${label} · ${price ? rupees(price) : 'paid already'} · ${minutes} min${closed ? ' · closed at night' : id === 'metro' && heavy ? ' · with a pressure cooker' : ''}`, icon: id === 'metro' ? 'walk' as const : 'fly-cab' as const, disabled: closed || (id !== 'queue' && !affords(world.state, { cash: -price })) };
      }),
    }, id => this.leave(id as HomewardId));
  }

  update(dt: number): void {
    for (const one of this.people) one.update(dt);
    if (this.bunty && !this.bunty.walking && this.sign?.visible) this.sign.setPosition(this.bunty.x, this.bunty.y - 13 + Math.sin(this.world.scene.time.now / 300) * 2);
  }

  destroy(): void {
    this.clutter.clear();
    for (const one of this.people) one.destroy();
  }
}
