import { dwellingOf } from '../../../art/homes/plan.ts';
import { applyEffects } from '../../../life/effects.ts';
import { happened, holds, papersOf, receive, remember } from '../../../life/papers.ts';
import { withLandlady, writeLetter } from '../../../life/papers/police.ts';
import { hearts } from '../../../life/social.ts';
import { advanceMinutes } from '../../../simulation.ts';
import type { Hands } from '../../gali/hands.ts';
import { perform, type Line } from '../../office/script.ts';
import type { Spot, World } from '../../world.ts';

const TRUNK = { x: 60, y: 146 } as const;
const TAP = { x: 62, y: 240 } as const;
/** On the side of her that is free: small talk happens on the other one. */
export const BESIDE_HER = { x: 146, y: 232 } as const;
/** From here on she signs things for him without a tap. */
const TRUSTED = 4;

/** What can be found at home: an old card under the bed, and a landlady who does not like paper. */
export class HomePapers {
  private readonly spots: Spot[];

  constructor(private readonly world: World, private readonly hands: Hands, private readonly parcel: () => void) {
    this.spots = [
      world.addSpot({ id: 'papers:trunk', at: dwellingOf(world.state.life.property.home)?.trunk ?? TRUNK, radius: 13, prompt: () => papersOf(world.state).stage !== 'none' && !holds(world.state, 'card') ? 'Look for the identity card in the trunk' : null, use: () => this.trunk() }),
      world.addSpot({ id: 'papers:tap', at: TAP, radius: 16, prompt: () => this.tapWanted ? 'Repair the dripping tap' : null, use: () => this.tap() }),
      world.addSpot({ id: 'papers:aunty', at: BESIDE_HER, radius: 18, prompt: () => this.wants(), speaker: 'Sushma aunty', use: () => this.aunty() }),
    ];
  }

  private get tapWanted(): boolean {
    const { state } = this.world;
    return happened(state, 'tap?') && !happened(state, 'tap');
  }

  // --- The trunk ---

  private trunk(): void {
    const { world, hands } = this;
    hands.start({ work: { verb: 'hold', seconds: 3.2 }, done: () => {
      world.apply(state => receive(advanceMinutes(state, 5), 'card'));
      perform(world, [
        { text: 'Two sweaters, a school tie, a box of Mum’s that says MEDICINE and is full of toffees.' },
        { text: 'And the card. I am seventeen on it, and I look as if somebody had just asked me for my card.' },
      ], () => world.toast('Identity card', { text: 'It proves who you are. The address on it is the old one, so it does not prove where you live.', tone: 'good', icon: 'papers-folder' }));
    } });
  }

  // --- The landlady ---

  private wants(): string | null {
    const { state } = this.world;
    const { stage, absent } = papersOf(state);
    if (withLandlady(state)) return 'Ask Sushma aunty about the parcel';
    if (stage === 'none' || stage === 'issued') return null;
    if (absent > 0 && !holds(state, 'letter') && stage === 'granted') return 'Ask Sushma aunty for a letter';
    return !holds(state, 'agreement') && !happened(state, 'agreed') && ['paid', 'booked'].includes(stage) ? 'Ask Sushma aunty for a rent agreement' : null;
  }

  private get by(): NonNullable<Line['by']> {
    return { at: this.world.prop('aunty') ?? { x: 166, y: 228 }, name: 'Sushma aunty' };
  }

  private aunty(): void {
    const { state } = this.world;
    if (withLandlady(state)) return this.parcel();
    if (papersOf(state).absent > 0 && papersOf(state).stage === 'granted') return this.letter();
    if (happened(state, 'tap') || hearts(state, 'aunty') >= TRUSTED) return this.agree();
    this.refuse();
  }

  private refuse(): void {
    const { world, by } = this;
    const again = happened(world.state, 'tap?');
    if (again) return world.shout('First the tap. A tap that drips is a tenant. I have no tenants.', by.at, by.name, 3800);
    perform(world, [
      { text: 'An agreement? On paper? Between us? What am I, a bank?', by },
      { text: 'Paper is for people who do not talk to each other. My last guest had an agreement. He also had a goat. It was not in the agreement.', by },
      { text: 'The tap by the water drum has been dripping since the elections. Not these elections. Repair that, and we will see what my hand does with a pen.', by },
    ], () => world.apply(state => remember(state, 'tap?')));
  }

  private tap(): void {
    const { world, hands, by } = this;
    hands.start({ work: { verb: 'turns', count: 10 }, done: how => {
      world.audio.cue(how === 'spoilt' ? 'splash' : 'clank');
      if (how === 'spoilt') return world.speak('Now it drips in two places. They answer each other.', 3000);
      world.apply(state => applyEffects(remember(advanceMinutes(state, 15), 'tap'), { fun: 4, friends: { aunty: 30 } }));
      perform(world, [{ text: 'Quarter turn, half turn, and then it was quiet. I had not known that I could hear it.' }, { text: 'It stopped! I thought I had gone deaf. Come here, guest.', by }], () => {});
    } });
  }

  private agree(): void {
    const { world, by } = this;
    perform(world, [
      { text: 'Write “guest”. Not “tenant”. Tenant is somebody I will have to throw out.', by },
      { text: 'There. My signature. It has only been on two things before: my wedding, and a complaint about the pump.', by },
    ], () => {
      world.apply(state => applyEffects(remember(state, 'agreed'), { friends: { aunty: 10 } }));
      world.toast('She has signed the draft', { text: 'It has to be typed on stamped paper: Always Right, the kiosk next to the Permit House, ₹350.', tone: 'good', icon: 'papers-pencil' });
    });
  }

  private letter(): void {
    const { world, by } = this;
    perform(world, [
      { text: 'Not found? You? I hear you every night! I hear you THINK. Give me the pen.', by },
      { text: '“He is quiet, mostly. He pays, mostly. He exists, always.” So. And my telephone number, in case somebody wants to argue.', by },
    ], () => {
      world.apply(writeLetter);
      world.toast('Sushma aunty’s letter', { text: 'The verification cell will accept it instead of a second visit. It is the hut beside the Permit House.', tone: 'good', icon: 'papers-letter' });
    });
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}
