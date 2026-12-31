import type Phaser from 'phaser';
import { place as inLane } from '../../art/gali/plan.ts';
import { rupees } from '../../format.ts';
import { did, didIt, enclaveOf } from '../../life/enclave.ts';
import { playsInLane } from '../../life/enclave/stories.ts';
import { buyCopy, copyPrice, dressedUp, forSale, hasPiece, inWardrobe, isBazaar, PIECE_IDS, PIECES, type PieceId } from '../../life/enclave/wardrobe.ts';
import { affords } from '../../life/effects.ts';
import { keeps } from '../../life/lane.ts';
import { postAt } from '../gali/routine.ts';
import type { SimState } from '../../types.ts';
import type { Spot, World } from '../world.ts';
import { ENCLAVE_ATLAS, Figure } from './figure.ts';
import type { Shopping } from './shopping.ts';
import { sewsForHim } from './stories/label.ts';
import type { Talk } from './talk.ts';

const PITCH = { x: 1260, y: 820 } as const;
const PLAY = { from: 960, to: 1110, at: inLane({ x: 598, y: 204 }) } as const;
/** Close enough to see a drain coming. */
const WATCH = inLane({ x: 622, y: 208 });
const STEP = inLane({ x: 534, y: 157 });
const WINDOW = inLane({ x: 214, y: 160 });
const HOME = inLane({ x: 180, y: 170 });
const NOTICE = 60;

const PATTER = ['Original copies! Sir, feel this. No, not so hard.', 'Same factory, sir. Different door.', 'In the photograph nobody can tell. In life, who looks?'] as const;
/** What the lane says when he comes home dressed as somebody else. */
const REMARKS = ['Look at him. Did somebody die, or did somebody marry?', 'Very handsome. Now go and change, the tank is leaking.', 'Is it a wedding? Whose? Why was I not told?', 'You look like your own landlord.'] as const;

const kantaIsOut = ({ day, minuteOfDay }: SimState): boolean => postAt('kanta', day, minuteOfDay, false) !== null;

/** Where the enclave and the rest of the city touch: the bazaar, and Lane No. 9. */
export class Crossings {
  private readonly pappu: Figure;
  private readonly rail: Phaser.GameObjects.Image;
  private readonly arnav: Figure;
  private readonly joyce: Figure;
  private readonly kept: Record<'orchid' | 'label', Phaser.GameObjects.Image>;
  private readonly spots: Spot[] = [];

  constructor(private readonly world: World, private readonly talk: Talk, private readonly shopping: Shopping) {
    const { scene } = world;
    const stand = (thing: string, { x, y }: { x: number; y: number }): Phaser.GameObjects.Image => scene.add.image(x, y, ENCLAVE_ATLAS, thing + ':0').setOrigin(0.5, 1).setDepth(y);
    this.pappu = new Figure(world, 'copyist', PITCH);
    this.rail = stand('rail', { x: PITCH.x - 28, y: PITCH.y - 4 });
    this.arnav = new Figure(world, 'arnav', PLAY.at);
    this.joyce = new Figure(world, 'joyce', WATCH).stand(null, 'left');
    this.kept = { orchid: stand('orchid-pink', STEP), label: stand('nametag', { x: WINDOW.x, y: WINDOW.y - 14 }) };
    this.hangSpots();
    this.settle();
  }

  private hangSpots(): void {
    const { world } = this;
    this.spots.push(
      world.addSpot({ id: 'enclave-copies', at: this.pappu.at, radius: 26, speaker: 'Pappu', prompt: () => this.pappu.at.visible ? 'Look at the original copies' : null, use: () => this.browse() }),
      world.addSpot({ id: 'enclave-arnav', at: this.arnav.at, radius: 20, speaker: 'Arnav', prompt: () => this.arnav.at.visible && !this.talk.hands.busy ? 'Talk to Arnav' : null, use: () => this.talk.to('arnav', { name: 'Arnav', at: this.arnav.at }) }),
      world.addSpot({ id: 'enclave-lanefit', at: HOME, radius: 16, speaker: 'Qadir', prompt: () => this.pins(world.state), use: () => this.shopping.fitting({ name: 'Qadir', at: WINDOW }) }),
    );
  }

  private pins(state: SimState): string | null {
    const { suit } = enclaveOf(state);
    const awake = state.minuteOfDay >= 520 && state.minuteOfDay < 1290;
    return awake && suit?.maker === 'lane' && suit.on < state.day && !this.talk.hands.busy ? 'Stand still for Qadir’s pins' : null;
  }

  settle(): void {
    const { state } = this.world;
    const selling = isBazaar(state);
    this.pappu.show(selling);
    this.rail.setVisible(selling);
    const { minuteOfDay, day } = state;
    const playing = playsInLane(state) && day % 7 !== 0 && minuteOfDay >= PLAY.from && minuteOfDay < PLAY.to;
    this.arnav.show(playing);
    this.joyce.show(playing);
    this.kept.orchid.setVisible(keeps(state, 'orchid'));
    this.kept.label.setVisible(sewsForHim(state));
  }

  // --- Pappu’s pitch ---

  private browse(): void {
    const { state } = this.world;
    const options = PIECE_IDS.filter(id => !hasPiece(state, id) && forSale(state, id)).map(id => ({
      id, label: `${PIECES[id].label}, ${rupees(copyPrice(state, id))}`, disabled: !affords(state, { cash: -copyPrice(state, id) }),
    }));
    const by = { at: this.pappu.at, speaker: 'Pappu' };
    if (!options.length) return this.world.shout('You have everything, sir. You are a department store.', by.at, by.speaker);
    const title = dressedUp(state) ? 'For a gentleman like you, a gentleman’s price.' : PATTER[(state.day / 7 | 0) % PATTER.length];
    this.world.menu({ title, options }, id => this.buy(id as PieceId), { from: by });
  }

  private buy(id: PieceId): void {
    this.world.apply(state => did(buyCopy(state, id), 'copy'));
    this.world.audio.play('cash');
    this.world.toast(`${PIECES[id].label}, a copy`, { text: `${PIECES[id].tell}. Nearly nobody will notice.`, icon: 'pricetag', tone: 'good' });
  }

  // --- Coming home ---

  update(): void {
    const { state, player, free } = this.world;
    if (!free || state.riding || didIt(state, 'admired') || !['suit', 'linen', 'evening'].includes(state.outfit) || !inWardrobe(state, state.outfit)) return;
    if (Math.hypot(player.x - STEP.x, player.y - STEP.y) > NOTICE || !kantaIsOut(state)) return;
    this.world.apply(now => did(now, 'admired'));
    this.world.shout(REMARKS[state.day % REMARKS.length], { x: STEP.x - 13, y: STEP.y + 4 }, 'Kanta');
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}
