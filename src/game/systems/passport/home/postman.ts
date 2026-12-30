import { dwellingOf } from '../../../art/homes/plan.ts';
import { gateOf } from './gate.ts';
import { papersOf } from '../../../life/papers.ts';
import type { Face } from '../../../life/papers/state.ts';
import { atGate, handOver, missPost, postHours, postMissed, withLandlady } from '../../../life/papers/police.ts';
import { applyEffects } from '../../../life/effects.ts';
import { formatClock } from '../../../simulation.ts';
import type { SimState } from '../../../types.ts';
import { perform } from '../../office/script.ts';
import type { Point, Spot, World } from '../../world.ts';
import { Body } from '../people.ts';
import type { Goodbye } from './goodbye.ts';
import { BESIDE_HER } from './papers.ts';

/** What she knows about the photograph, without having opened anything. */
const PHOTO: Record<Face, string> = { calm: 'you look like your own uncle', smile: 'they let you smile', blink: 'you blinked', surprised: 'you look as if somebody had pinched you', crooked: 'you are not quite in the picture' };

/** The last person in this story who carries it anywhere. */
export class Postman {
  private readonly spot: Spot;
  private readonly gate: Point;
  private man: Body | null = null;
  /** He does not walk off in the middle of a sentence because it is one o'clock. */
  private talking = false;

  constructor(private readonly world: World, private readonly goodbye: Goodbye) {
    this.gate = gateOf(world.state);
    this.spot = world.addSpot({ id: 'papers:postman', at: this.gate, radius: 24, riding: true, prompt: () => this.man ? 'The postman' : null, speaker: 'Kishan, the postman', use: () => this.receive() });
    this.time();
  }

  time(before?: SimState): void {
    if (this.talking) return;
    const { world } = this;
    if (before && postMissed(before, world.state)) this.missed();
    const here = atGate(world.state);
    if (here && !this.man) this.man = new Body(world, 'kishan', this.gate);
    if (!here && this.man) this.leave();
    this.remind(here);
  }

  private leave(): void {
    if (this.man) this.goodbye.wave(this.man);
    this.man = null;
  }

  private missed(): void {
    const { world } = this;
    world.apply(missPost);
    const kept = withLandlady(world.state);
    world.toast('The postman was here', { text: kept ? 'Twice nobody. He has left it with Sushma aunty, who signed with a look.' : `It needs a signature. He comes again on the next working day, from ${formatClock(postHours(world.state).from)} to ${formatClock(postHours(world.state).to)}.`, tone: 'bad', icon: 'mail' });
  }

  private remind(here: boolean): void {
    const { state } = this.world;
    const { stage, due } = papersOf(state);
    const kept = withLandlady(state);
    this.world.track('papers-post', stage === 'posted' && (kept || state.day >= due) ? {
      title: kept ? 'A parcel with Sushma aunty' : here ? 'The postman is at your door' : 'The postman comes today', icon: 'mail', order: here ? 0 : 3, tone: 'gold',
      detail: kept ? 'In the passage, beside her' : `${formatClock(postHours(state).from)} to ${formatClock(postHours(state).to)}, and he needs a signature`, target: kept ? BESIDE_HER : this.gate,
    } : null);
  }

  update(): void {
    this.man?.lookAt(this.world.player);
  }

  // --- Navy blue ---

  private receive(): void {
    const { world, man } = this;
    if (!man) return;
    if (world.state.riding || world.state.pushing) world.dismount();
    this.talking = true;
    const by = { at: man, name: 'Kishan, the postman' };
    perform(world, [
      { text: `Aman${dwellingOf(world.state.life.property.home) ? '' : ', Room 11'}? Sign here. And here. The second one is for my own book. I collect them.`, by },
      { text: 'I had it under my shirt since the crossing, because of the clouds.', by },
    ], () => world.menu({
      title: 'He does not go. He looks at the envelope, and then at me.',
      options: [
        { id: 'tip', label: 'Give him something for tea · ₹50', disabled: world.state.balanceInr < 50, icon: 'cash' },
        { id: 'open', label: 'Open it in front of him', icon: 'papers-passport' },
      ],
    }, id => perform(world, id === 'tip'
      ? [{ text: 'No, no. Put it away. I bring bills all day. Bills! I only wanted to see a face when it is one of these.', by }]
      : [{ text: 'There. That is the face. I bring bills all day, you know. I walk home slower on such days, so that it lasts.', by }], () => {
      world.apply(state => applyEffects(state, { xp: { charm: 5 } }));
      this.open();
    }), { cancel: null }));
  }

  /** From the landlady it is the same envelope, held up against the light a few times. */
  parcel(): void {
    const { world } = this;
    const by = { at: world.prop('aunty') ?? { x: 166, y: 228 }, name: 'Sushma aunty' };
    perform(world, [
      { text: `It came twice for you, and twice you were not there. I have not opened it. It is navy blue, has thirty-six pages, and ${PHOTO[papersOf(world.state).face ?? 'calm']}.`, by },
      { text: 'Go on. My husband and I always wanted to see the sea from the other side. Look at it for us as well.', by },
    ], () => this.open());
  }

  private open(): void {
    const { world } = this;
    const maa = { at: world.player, name: 'Mum, on the phone' };
    this.talking = false;
    world.apply(handOver);
    world.audio.cue('level-up');
    this.time();
    perform(world, [
      { text: 'It is smaller than I thought. My name is in it, and nobody has spelt it wrong.' },
      { text: 'It came? Read it to me. No, from the beginning. Slowly.', by: maa },
      { text: 'I read her everything. Name, date, place of birth. On the last page it says: name of mother.' },
      { text: '...I am in there? In a passport?', by: maa },
      { text: 'We had a steel box for important papers. Your grandmother bought it. I always kept buttons in it.', by: maa },
      { text: 'Do not lose it, son. Everybody says that, I know. But in this family nobody ever had one to lose.', by: maa },
    ], () => world.hud({ type: 'card', card: { title: 'A passport', kicker: `Number ${papersOf(world.state).number}`, icon: 'papers-passport', tone: 'gold', button: 'Into the breast pocket', lines: ['Thirty-six pages, one photograph, thirty-four empty ones to go.', 'It is in the Papers app. Visas are next door to the Permit House, on a carpet: the Emirates, Singapore, Japan, Switzerland and Britain.'] } }));
  }

  destroy(): void {
    this.world.track('papers-post', null);
    this.man?.destroy();
    this.world.removeSpot(this.spot);
  }
}
