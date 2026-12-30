import type Phaser from 'phaser';
import { doorAt, local, place, WALL } from '../../art/enclave/plan.ts';
import { rupees } from '../../format.ts';
import { ADDRESSES, admit, did, didIt, dropParcel, enclaveOf, everDid, isJacketDay, PARCEL_FEE, parcelsLeft, takeParcel, type AddressId } from '../../life/enclave.ts';
import { sewsForHim } from './stories/label.ts';
import { stage } from '../../life/enclave/stories.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import type { Spot, World } from '../world.ts';
import { pass } from '../office/script.ts';
import { ENCLAVE_ATLAS } from './figure.ts';
import { converse, feel, type Speaker } from './script.ts';
import type { Talk } from './talk.ts';

const PARCEL = 'enclave-parcel';
const VALET = { pay: 50, tip: 15, minutes: 25, aDay: 2 } as const;
/** By how many of the two cars came with a tip. */
const VERDICTS: Record<number | 'scratched', string> = {
  2: 'Like putting two babies to bed. Two very wide babies.', 1: 'One guest smiled. The other one counted his doors.', 0: 'They are parked. Let us not go into how.',
  scratched: 'Stop. Please. I shall do the rest with my eyes closed, and they will be safer. Half.',
};
const DOG = { pay: 45, minutes: 25 } as const;
const RAIL = 40;
const HANDOVERS = [
  'A hand comes out, takes it, and says thank you to the parcel.', 'The camera looks at me. I look at the camera. They sign for it together.',
  'It is weighed, scanned and carried in by two people.', 'They ask me to put it down gently. Then they ask me to do it again.',
] as const;

/** Ways to be here that somebody pays for. */
export class Jobs {
  private readonly carried: Phaser.GameObjects.Image;
  private drop: Spot | null = null;

  constructor(private readonly world: World, private readonly talk: Talk) {
    this.carried = world.scene.add.image(0, 0, ENCLAVE_ATLAS, 'parcel:0').setOrigin(0.5, 1).setVisible(false);
    this.offers();
    this.settle();
  }

  private offers(): void {
    const idle = (state: SimState): boolean => !enclaveOf(state).parcels.to;
    const outside = (): boolean => local(this.world.player).x < WALL.x;
    this.talk.offer(
      { id: 'parcel', who: 'rukmini', label: state => `Carry a parcel in for ${rupees(PARCEL_FEE)} (${parcelsLeft(state)} left today)`, when: state => idle(state) && parcelsLeft(state) > 0 && this.onFoot(state), run: by => this.take(by) },
      { id: 'card', who: 'rukmini', label: () => 'Ask about the card in the hatch: valet wanted', when: state => !everDid(state, 'valet') && !didIt(state, 'card'), run: by => this.card(by) },
      { id: 'shift', who: 'rukmini', label: () => 'Sign in as one of Irfan’s men', when: state => everDid(state, 'valet') && enclaveOf(state).pass?.day !== state.day && outside(), run: by => this.signIn(by) },
      { id: 'hire', who: 'irfan', label: () => 'I am here about the card', when: state => !everDid(state, 'valet'), run: by => this.interview(by) },
      { id: 'park', who: 'irfan', label: state => `Park two cars, ${rupees(VALET.pay)} and tips (${VALET.aDay - this.shifts(state)} left today)`, when: state => everDid(state, 'valet') && this.shifts(state) < VALET.aDay && !state.riding, run: by => this.park(by) },
      { id: 'dog', who: 'pearls', label: () => `Walk Kevin round the garden, ${rupees(DOG.pay)}`, when: state => !didIt(state, 'dog') && !state.riding && !enclaveOf(state).room, run: by => this.walkDog(by) },
      { id: 'rail', who: 'qadir', label: () => `Take the other end of the rail, ${rupees(RAIL)}`, when: state => stage(state, 'label') > 0 && isJacketDay(state.day) && !didIt(state, 'rail'), run: by => this.rail(by) },
    );
  }

  private readonly onFoot = ({ riding, pushing }: SimState): boolean => !riding && !pushing;
  private shifts(state: SimState): number { return Number(didIt(state, 'park-0')) + Number(didIt(state, 'park-1')); }

  // --- Parcels ---

  private take(by: Speaker): void {
    this.world.apply(takeParcel);
    this.world.audio.cue('pop', { volume: 0.1 });
    this.world.shout(ADDRESSES[enclaveOf(this.world.state).parcels.to as AddressId], by.at, by.name, 4200);
    this.settle();
  }

  /** The address is a remark. The marker appears for whoever cannot be bothered with remarks. */
  settle(): void {
    const to = enclaveOf(this.world.state).parcels.to as AddressId | null;
    if (!to === !this.drop) return;
    if (this.drop) this.world.removeSpot(this.drop);
    this.drop = null;
    if (!to) return this.world.track(PARCEL, null);
    const at = place(doorAt(to));
    this.world.track(PARCEL, { title: 'Parcel, by hand', detail: ADDRESSES[to], icon: 'parcel', tone: 'info', target: at, order: 1 });
    this.drop = this.world.addSpot({ id: 'enclave-drop', at, radius: 20, prompt: () => this.onFoot(this.world.state) ? 'Hand over the parcel' : null, use: () => this.deliver() });
  }

  private deliver(): void {
    const { state } = this.world;
    const line = HANDOVERS[(state.day + parcelsLeft(state)) % HANDOVERS.length];
    this.world.audio.play('doorOpen');
    feel(this.world, { cash: PARCEL_FEE, stats: { deliveries: 1 } }, dropParcel);
    this.world.speak(line, 3600);
    this.settle();
  }

  update(): void {
    const { player, state } = this.world;
    this.carried.setVisible(this.drop !== null && !state.riding).setPosition(player.x + 1, player.y - 6).setDepth(player.y + 0.5);
  }

  // --- Forty metres at a time ---

  private card(by: Speaker): void {
    converse(this.world, ['Valets wanted. Must have driven something, must not say what.', 'I will put you down as an interview. It is the only reason in this book with good handwriting.', 'You may use the main gate. Once. Enjoy it.'], by,
      () => this.world.apply(state => admit(did(state, 'card'), 'interview')));
  }

  private signIn(by: Speaker): void {
    this.world.apply(state => admit(state, 'interview'));
    this.world.shout('In. Name, Aman. Reason, other people’s cars.', by.at, by.name);
  }

  private interview(by: Speaker): void {
    converse(this.world, ['So. You have driven what?'], by, () => this.world.menu({
      title: 'Irfan has a very good moustache and all the keys',
      options: [{ id: 'truth', label: 'A scooter from 2012.' }, { id: 'lie', label: 'Oh, everything.' }, { id: 'care', label: 'Whatever it is, I bring it back the same.' }],
    }, id => this.hired(id, by), { cancel: null, from: { at: by.at, speaker: by.name } }));
  }

  private hired(answer: string, by: Speaker): void {
    const replies: Record<string, string> = {
      truth: 'Then you know what it is to fear a wall. Good.', lie: 'Nobody who has driven everything says oh.', care: 'That is the whole job. The rest is moustache.',
    };
    converse(this.world, [replies[answer], 'The rules. Never move the seat. Never touch the radio. If there is a dog in it, it is the dog’s car.', 'You are hired. Do not tell anybody that it was easy.'], by, () => {
      feel(this.world, { xp: { charm: 6 } }, state => admit(did(state, 'valet'), 'interview'));
      this.world.toast('Valet at the Palmyra', { text: 'Two rounds a day, two cars a round. Sign in at the staff entrance, or come by the front if you can.', icon: 'key', tone: 'good' });
    });
  }

  private park(by: Speaker): void {
    const turn = this.shifts(this.world.state);
    this.world.play('valet', { turn }, ({ finished, won, extra }) => {
      if (!finished) return this.world.shout('You have left it in the middle of the lot. As a style, it is brave.', by.at, by.name);
      pass(this.world, state => advanceMinutes(state, VALET.minutes), () => this.paid(turn, won, extra?.tip ?? 0, by));
    });
  }

  private paid(turn: number, won: boolean, tips: number, by: Speaker): void {
    const cash = won ? VALET.pay + tips * VALET.tip : VALET.pay / 2;
    feel(this.world, { cash, xp: { riding: won ? 5 : 2 } }, state => did(state, 'park-' + turn));
    this.world.shout(VERDICTS[won ? tips : 'scratched'], by.at, by.name, 4000);
  }

  // --- Kevin ---

  private walkDog(by: Speaker): void {
    const from = place({ x: 430, y: 330 });
    this.talk.hands.start({
      work: { verb: 'balance', seconds: 9 }, from, to: place({ x: 508, y: 372 }), done: how => {
        this.world.audio.cue('bark', { volume: 0.12, rate: 1.7 });
        pass(this.world, state => advanceMinutes(state, DOG.minutes), () => {
          feel(this.world, { cash: DOG.pay, fun: 5, stats: { petted: 1 } }, state => did(state, 'dog'));
          this.world.shout(how === 'spoilt' ? 'He has been in the lavender. He has never been in the lavender. Look at him smile.' : 'He did not look back at me once. How wonderful. How dreadful.', by.at, 'Mrs. Talwar');
        });
      },
    });
  }

  private rail(by: Speaker): void {
    this.talk.hands.start({
      work: { verb: 'balance', seconds: 6 }, done: () => {
        feel(this.world, { cash: RAIL }, state => admit(did(state, 'rail'), 'jackets'));
        this.world.shout(sewsForHim(this.world.state) ? 'Today we take them in by the front, and slowly.' : 'Good. Not one of them knows that it has travelled.', by.at, by.name);
      },
    });
  }

  destroy(): void {
    this.world.track(PARCEL, null);
  }
}
