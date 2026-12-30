import { holds, receive } from '../../life/papers.ts';
import { askRecords, complete, expected, PRICES } from '../../life/papers/folder.ts';
import { hunting, keyFound, startHunt, teaPlace } from '../../life/papers/teaMan.ts';
import { applyEffects } from '../../life/effects.ts';
import { officeOpen } from '../../life/papers/visit.ts';
import type Phaser from 'phaser';
import { AT, YARD } from '../../art/passport/plan.ts';
import type { SimState } from '../../types.ts';
import type { Spot, World } from '../world.ts';
import { deal, heardOut } from './hint.ts';
import { perform } from '../office/script.ts';
import { Body, keeper, thing } from './people.ts';

const VOHRA = { at: { x: AT.records.x, y: AT.records.y - 14 }, name: 'Mr. Vohra' };
/** From here he hears forty keys before he sees the man. */
const EARSHOT = 150;
const JINGLE = 1.9;

const overTheCounter = (state: SimState): SimState => applyEffects(receive(state, 'birth'), { cash: -PRICES.birth });

/** A copy of the day he was born, behind a cupboard, behind a key, behind a man, behind a tea. */
export class Records {
  private readonly spot: Spot;
  private readonly window: readonly Phaser.GameObjects.Image[];
  private man: Body | null = null;
  private found: Spot | null = null;
  private quiet = 0;

  constructor(private readonly world: World) {
    this.spot = world.addSpot({ id: 'permit:records', at: AT.records, radius: 15, prompt: 'The records window', speaker: VOHRA.name, use: () => this.ask() });
    const { x, y } = { x: YARD.house.x - 51, y: YARD.house.y - 18 };
    this.window = [keeper(world, 'vohra', { x, y }, 13, YARD.house.y + 0.2), thing(world, 'bars', { x, y }, YARD.house.y + 0.3)];
    this.time();
  }

  time(): void {
    for (const image of this.window) image.setVisible(officeOpen(this.world.state));
  }

  private ask(): void {
    const { world } = this;
    const { state } = world;
    if (!officeOpen(state)) return world.speak('The shutter is down. Behind it somebody is locking a cupboard, slowly, for the third time.');
    if (heardOut(world, 'permit:records', VOHRA.at)) return;
    if (holds(state, 'birth')) return world.speak('"You have your birth certificate. One is enough. Most people manage with one."');
    if (expected(state, 'birth') !== null) return world.speak('"Tomorrow. I said tomorrow. Yesterday I also said tomorrow, but to somebody else."');
    if (hunting(state)) return world.speak(`"Still at tea. ${teaPlace(state)!.clue}"`, 4200);
    if (state.balanceInr < PRICES.birth) return world.speak('"The fee is twenty rupees. For your whole birth. I think it is fair."');
    deal(world, {
      office: 'permit:records', at: VOHRA.at, complete: true,
      proper: { label: `Come back tomorrow · ₹${PRICES.birth}`, minutes: 0 },
      push: { label: 'Look at him until he remembers', who: 'vohra' },
      correct: 'The man is here. The key is here. I do not know what to do with my hands.',
      fee: PRICES.birth,
      paid: () => this.hand(overTheCounter),
      correctly: () => this.hand(overTheCounter),
      properly: () => {
        world.apply(askRecords);
        world.speak('"Name, date, twenty rupees. Tomorrow. It will come to your phone and then to your door, like everything."', 3600);
      },
      refused: () => this.send(),
    });
  }

  private hand(change: Parameters<World['apply']>[0]): void {
    const { world } = this;
    world.apply(change);
    world.audio.cue('stamp');
    world.toast('Birth certificate, copy', { text: complete(world.state) ? 'That was the last one. The folder is complete.' : 'It proves the day. Counter B asks for that.', tone: 'good', icon: 'papers-letter' });
  }

  private send(): void {
    const { world } = this;
    world.apply(startHunt);
    perform(world, [{ text: 'All right. The man is called Kishori, the key is on a ring with forty others, and I never told you.', by: VOHRA }, { text: teaPlace(world.state)!.clue, by: VOHRA }], () => {});
  }

  // --- Forty keys on one ring ---

  update(dt: number): void {
    const place = teaPlace(this.world.state);
    if (!place) return this.away();
    const { player, audio, free } = this.world;
    if (!this.man) this.arrive(place);
    const far = Math.hypot(player.x - place.at.x, player.y - place.at.y);
    if (!free || far > EARSHOT || (this.quiet -= dt) > 0) return;
    this.quiet = JINGLE;
    audio.cue('clank', { volume: 0.02 + 0.09 * (1 - far / EARSHOT), rate: 1.9 });
    if (far < 90) this.world.float('jingle', 'gold', this.man!);
  }

  private arrive({ at, near }: NonNullable<ReturnType<typeof teaPlace>>): void {
    this.world.track('papers-key', { title: 'The man with forty keys', detail: near, icon: 'papers-letter', order: 12 });
    this.man = new Body(this.world, 'crowd4', at).face('down');
    this.found = this.world.addSpot({ id: 'permit:key', at, radius: 24, riding: true, prompt: 'Ask the man with forty keys', speaker: 'Kishori', use: () => this.meet() });
  }

  private meet(): void {
    const { world } = this;
    if (world.state.balanceInr < PRICES.birth) return world.speak('"Twenty rupees, for the register. I would lend it to you, but then I would have to register that."');
    const by = { at: this.man!, name: 'Kishori' };
    perform(world, [
      { text: 'Mr. Vohra sent you? He could also have opened it himself. It is never locked.', by },
      { text: 'I carry the certificates with me now. People find me faster than they find the window.', by },
      { text: 'He had mine in his shirt pocket. It was warm, and it smelled of ginger.' },
    ], () => this.hand(keyFound));
  }

  private away(): void {
    if (!this.man) return;
    this.world.track('papers-key', null);
    if (this.found) this.world.removeSpot(this.found);
    this.man.destroy();
    this.man = this.found = null;
  }

  destroy(): void {
    this.away();
    this.world.removeSpot(this.spot);
  }
}
