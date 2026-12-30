import { rupees } from '../../format.ts';
import { applyEffects, money } from '../../life/effects.ts';
import { certificatePrice, certify, currentOwned, did, didToday, everDid, inCar, insure, missingPaper, OLD_SCOOTER, patchOwned, premium, silent, type Owned } from '../../life/garage.ts';
import { modelOf } from '../../life/garage/catalogue.ts';
import { gain } from '../../life/skills.ts';
import { parkedNeatly, speedOf, type Bump } from '../../riding.ts';
import { roadsUnder } from '../../surface.ts';
import { STOP_OFFSET } from '../../traffic.ts';
import { oddment } from './props.ts';
import { OPENING } from '../gali/doors.ts';
import type { Point, World } from '../world.ts';

const PAPERS_FINE = 500;
/** Chance that a hard hole finds a nail in it. */
const NAIL = 0.07;
const ANSWERS_WITHIN = 170;
/** Pixels he has to drive before putting it somewhere counts as parking it. */
const A_DRIVE = 700;

/** What can have run out, and how it is put right through a car window. */
const PAPERS = {
  certificate: { name: 'pollution certificate', label: 'Let the man with the machine test it', price: certificatePrice, renew: certify },
  insurance: { name: 'insurance', label: 'Insure it on the phone while he watches', price: premium, renew: insure },
} as const;
const CONSTABLE: Record<string, string> = {
  renew: '"Now it says pass. I like it when it says pass. Go, go, you are holding up a bus."',
  fine: '"Receipt, stamp, date. It does not renew itself, sir. Tomorrow I will be standing here as well."',
  sorry: '"Sorry is not a paper. But it is your first time. Tomorrow I bring the receipt book."',
};

/** Half the gap a scooter can use and a car cannot. */
const POST_APART = 15;

const SILENT_STARTS = [
  'I pressed the button. Nothing happened. I pressed it again. Now it is off. It was on.',
  'It says ready. I say: are you sure? It says ready.',
  'I listened for the engine. A bird answered.',
];

const ARGUMENT = ['He says: move.', 'I say: where?', 'He says: anywhere.', 'I say something about his mother’s driving school.', 'He has no answer to that. We both feel better.'];

/** Everything about driving that is not driving: horns, nails, scratches, parking, papers. */
export class Cabin {
  private wasRiding = false;
  private drivingCar = false;
  private driven = 0;
  private argument = 0;
  private cooled = 0;
  private posts: Phaser.Physics.Arcade.StaticBody | null = null;

  constructor(private readonly world: World) {
    world.scene.events.on('ride:start', this.onStart, this).on('ride:horn', this.onHorn, this).on('ride:jolt', this.onJolt, this)
      .on('ride:crash', this.onCrash, this).on('ride:junction', this.onJunction, this);
    for (const side of [-1, 1]) world.shadow(oddment(world, 'post', { x: OPENING.x + side * POST_APART, y: OPENING.y + 2 }), false);
  }

  private get mine(): Owned | null {
    const { state } = this.world;
    return state.life.garage.trial ? null : currentOwned(state);
  }

  update(dt: number): void {
    const { state } = this.world;
    this.cooled = Math.max(0, this.cooled - dt);
    if (!this.cooled) this.argument = 0;
    this.guardLane(state.riding && inCar(state));
    if (this.wasRiding && !state.riding && this.drivingCar && !state.incident && this.driven > A_DRIVE) this.judgeParking();
    this.driven = state.riding ? this.driven + speedOf(this.world.motion) * dt : 0;
    this.wasRiding = state.riding;
    this.drivingCar = inCar(state);
  }

  /** Two iron posts, for whoever thinks a car would fit into Lane No. 9. */
  private guardLane(car: boolean): void {
    if (car === !!this.posts) return;
    if (this.posts) this.world.removeWall(this.posts);
    this.posts = car ? this.world.addWall([OPENING.x - 26, OPENING.y - 12, 52, 14]) : null;
  }

  private judgeParking(): void {
    const { world } = this;
    const { player, motion, scooter } = world;
    const neat = parkedNeatly(motion.heading, roadsUnder(scooter.x, scooter.y));
    if (neat === null || neat < 0.35) return;
    world.float(neat > 0.8 ? 'Parked like a drawing' : neat > 0.6 ? 'Straight enough' : 'Parked, more or less', neat > 0.8 ? 'gold' : 'good', player);
    if (neat > 0.6) world.apply(state => gain(state, 'riding', neat > 0.8 ? 3 : 1));
  }

  /** The first few times, silence is alarming. */
  private onStart(): void {
    const { world } = this;
    if (!silent(world.state) || world.state.life.garage.trial) return;
    const line = SILENT_STARTS.findIndex((_, i) => !everDid(world.state, `silence:${i}`));
    if (line < 0) return;
    world.apply(state => did(state, `silence:${line}`));
    world.speak(SILENT_STARTS[line], 4000);
  }

  // --- The horn, which is a language ---

  private onHorn(): void {
    const { world } = this;
    const { x, y } = world.player;
    const near = world.traffic.vehicles.filter(({ kind }) => kind !== 'bicycle' && kind !== 'cart').map(one => ({ one, away: Math.hypot(one.x - x, one.y - y) }))
      .filter(({ away }) => away < ANSWERS_WITHIN).sort((a, b) => a.away - b.away)[0]?.one;
    if (!near) return;
    this.cooled = 5;
    world.scene.time.delayedCall(260 + Math.random() * 240, () => world.audio.playHonk(near.kind === 'bus' || near.kind === 'truck' ? 0.62 : near.kind === 'motorbike' ? 1.5 : 1, 0.05));
    const line = ARGUMENT[this.argument++];
    if (this.argument > 2 && line) world.speak(line, 2000);
    if (this.argument === ARGUMENT.length && !didToday(world.state, 'argument')) world.apply(state => did(applyEffects(state, { fun: 3 }), 'argument'));
  }

  // --- What the road does to it ---

  private onJolt(strength: number, bump: Bump): void {
    const { mine, world } = this;
    if (!mine || mine.flat || bump !== 'pothole' || mine.key === OLD_SCOOTER) return;
    if (Math.random() > NAIL * strength) return;
    world.apply(state => patchOwned(state, mine.key, { flat: true }));
    world.audio.cue('pop', { volume: 0.2, rate: 0.6 });
    world.speak('A small sigh from underneath, like an aunt sitting down. That is a tyre. The Garage app knows a man.', 4600);
  }

  private onCrash(strength: number): void {
    const { mine, world } = this;
    if (!mine || mine.key === OLD_SCOOTER || strength < 0.25) return;
    const first = !mine.scratches;
    world.apply(state => patchOwned(state, mine.key, { scratches: Math.min(20, mine.scratches + 1) }));
    world.dress();
    if (!first) return;
    const days = world.state.day - mine.day;
    world.apply(state => ({ ...state, mood: 'annoyed' }));
    world.speak(days ? `Day ${days}. The first scratch. I heard it in my teeth.` : 'The first scratch, on the first day. I heard it in my teeth.', 4600);
    if (modelOf(mine.model).wheels === 4) world.scene.time.delayedCall(4800, () => world.state.riding && world.speak('Now it is mine.', 2200));
  }

  // --- Papers ---

  /** A constable with time looks at the windscreen, not at the driver. Once a day, and the first time only looks. */
  private onJunction(): void {
    const { mine, world } = this;
    const { state } = world;
    // Without a helmet they have something else to talk about.
    if (!mine || state.day < 3 || state.menu || didToday(state, 'papers') || !(state.helmet || inCar(state))) return;
    const missing = missingPaper(state, mine);
    const first = !everDid(state, 'papers');
    if (missing && (first || state.balanceInr >= 1)) this.readPapers(mine, missing, first);
  }

  private readPapers(mine: Owned, missing: keyof typeof PAPERS, first: boolean): void {
    const { world } = this;
    world.apply(state => did(state, 'papers'));
    world.audio.play('whistle');
    const { [missing]: { name, label, price, renew } } = PAPERS;
    const cost = price(mine);
    const { balanceInr } = world.state;
    const fine = Math.min(PAPERS_FINE, Math.floor(balanceInr));
    world.menu({
      title: `"The ${name} of this ${inCar(world.state) ? 'car' : 'machine'} has run out. I am not angry. I am only reading it aloud."`,
      options: [
        { id: 'renew', label: `${label}, ${rupees(cost)}`, icon: 'pricetag', disabled: balanceInr < cost },
        first ? { id: 'sorry', label: 'Say sorry, and mean it' } : { id: 'fine', label: `Pay the fine and take the receipt, ${rupees(fine)}`, icon: 'challan' },
      ],
    }, id => {
      if (id === 'renew') world.apply(state => renew(state, mine.key));
      if (id === 'fine') world.apply(state => money(state, -fine));
      if (id !== 'sorry') world.audio.cue('stamp');
      world.speak(CONSTABLE[id], 4400);
    }, { cancel: null, from: { at: this.constable, speaker: 'Constable' } });
  }

  /** He stands at the crossing they have just met at. */
  private get constable(): Point {
    const { player: { x }, signals } = this.world;
    const nearest = signals.reduce((best, one) => Math.abs(one.x - x) < Math.abs(best.x - x) ? one : best);
    return { x: nearest.x - STOP_OFFSET - 13, y: 332 };
  }

  destroy(): void {
    this.world.scene.events.off('ride:start', this.onStart, this).off('ride:horn', this.onHorn, this).off('ride:jolt', this.onJolt, this)
      .off('ride:crash', this.onCrash, this).off('ride:junction', this.onJunction, this);
  }
}
