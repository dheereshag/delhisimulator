import { doorAt, place, PLOTS } from '../../art/enclave/plan.ts';
import { rupees } from '../../format.ts';
import { did, didIt, enclaveOf, everDid } from '../../life/enclave.ts';
import { apply, CLUB_FEE, elected, join, mayInterview, placeInQueue, QUESTIONS, VOUCHERS } from '../../life/enclave/club.ts';
import { dressedUp } from '../../life/enclave/wardrobe.ts';
import { affords, applyEffects } from '../../life/effects.ts';
import { keep, respectBy } from '../../life/lane.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { openMarbleShowroom } from '../garage.ts';
import type { World } from '../world.ts';
import { pass } from '../office/script.ts';
import { charityNow } from './roomPlans.ts';
import type { Rooms } from './rooms.ts';
import { converse, feel, type Speaker } from './script.ts';
import type { Talk } from './talk.ts';

/** The three plots, for whoever has eleven lives of salary. */
const BOARDS = [
  { price: 1_380_000, text: 'Quiet. Nothing has ever happened here.' },
  { price: 1_500_000, text: 'Smaller, between two people who do not speak.' },
  { price: 1_620_000, text: 'Next to the club. The clock can be heard, but not relied on.' },
] as const;
const PLEDGES = [200, 1000] as const;
/** What the lane needs is a washer and a second tap. What a gala raises is a gala. */
const WASHER = 340;
const REST = 30;

/** The club, its good causes, and the doors that are only looked at. */
export class Society {
  constructor(private readonly world: World, private readonly talk: Talk, private readonly rooms: Rooms) {
    this.frontDoors();
    this.clubBusiness();
    this.goodCauses();
    rooms.add({
      room: 'club', id: 'chair', at: { x: 462, y: 216 }, radius: 22, prompt: state => charityNow(state) || didIt(state, 'chair') ? null : enclaveOf(state).club.member ? 'Sink into an armchair' : 'Look at the armchair', use: () => this.armchair(),
    });
  }

  // --- On the avenue ---

  private frontDoors(): void {
    const { world } = this;
    const door = place(doorAt('marble'));
    world.addSpot({
      id: 'enclave-marble', at: door, radius: 18, prompt: () => world.state.riding ? null : 'Go in · Regent, marble and motor cars',
      use: () => openMarbleShowroom(world, { door, curb: place({ x: doorAt('marble').x + 6, y: 235 }) }),
    });
    for (const [i, { id, name, door: at }] of PLOTS.entries()) {
      const { price, text } = BOARDS[i];
      world.addSpot({
        id: 'enclave-' + id, at, radius: 16, prompt: () => world.state.riding ? null : `Read the board · ${name}`,
        use: () => world.hud({ type: 'card', card: { kicker: 'For sale, to the right sort of cheque', title: `${name}, Orchid Enclave`, lines: [text, `${rupees(price)}. At today’s pace, that is ${this.lives(price)}.`], icon: 'pricetag', button: 'Walk on, slowly' } }),
      });
    }
  }

  private lives(price: number): string {
    const { day, life: { stats } } = this.world.state;
    const years = Math.round(price / Math.max(100, (stats.earned ?? 0) / day) / 365);
    return years > 120 ? `${years.toLocaleString('en-US')} years of work, with no lunch` : `${years} years, which is a plan`;
  }

  // --- The Verandah Club ---

  private clubBusiness(): void {
    // He goes to the sales as well, but he leaves the club’s papers at the club.
    const atDesk = (state: SimState): boolean => enclaveOf(state).room === 'club';
    const applied = (state: SimState): boolean => enclaveOf(state).club.applied !== null;
    const member = (state: SimState): boolean => enclaveOf(state).club.member;
    this.talk.offer(
      { id: 'jacket', who: 'rebello', icon: 'formal', label: () => 'Borrow the jacket behind the door', when: state => atDesk(state) && !dressedUp(state) && !didIt(state, 'jacket'), run: by => this.borrow(by) },
      { id: 'apply', who: 'rebello', icon: 'study', label: () => `Apply for membership, ${rupees(CLUB_FEE)}`, when: state => atDesk(state) && !applied(state) && !member(state), run: by => this.form(by) },
      { id: 'queue', who: 'rebello', icon: 'snooze', label: state => `Ask about your place in the queue (${placeInQueue(state)})`, when: state => atDesk(state) && applied(state) && !member(state) && !mayInterview(state), run: by => this.queue(by) },
      { id: 'interview', who: 'rebello', icon: 'study', label: () => 'Meet the committee', when: state => atDesk(state) && mayInterview(state) && !didIt(state, 'committee'), run: by => this.committee(by) },
    );
  }

  private borrow(by: Speaker): void {
    this.world.apply(state => did(state, 'jacket'));
    converse(this.world, ['It has been to more dinners than I have. There is a mint in the left pocket. It belongs to the jacket.', 'The Palmyra will seat it. Bring it back before it is missed. It is never missed.'], by);
  }

  private form(by: Speaker): void {
    if (!affords(this.world.state, { cash: -CLUB_FEE })) return converse(this.world, [`The form is free. Handing it in costs ${rupees(CLUB_FEE)}.`, 'It keeps out people who cannot count, and people who can.'], by);
    this.world.apply(apply);
    this.world.audio.cue('stamp', { volume: 0.12 });
    converse(this.world, [
      `You are number ${placeInQueue(this.world.state)}. We admit two a year, when nature allows it.`, '> That is fifteen hundred years.', 'It does seem to go faster if three residents write a line for you.', `Three. Not ${VOUCHERS - 1} and a cousin.`,
    ], by);
  }

  private queue(by: Speaker): void {
    const { vouched } = enclaveOf(this.world.state).club;
    converse(this.world, [
      `Number ${placeInQueue(this.world.state)!.toLocaleString('en-US')}. ${['Nobody has written yet.', 'One letter has come. It smells of flowers, or of petrol. It is hard to say.', 'Two letters. The committee is alarmed.'][vouched.length]}`,
      vouched.length ? 'One is asked to know people before one can get to know people.' : 'You might be useful to somebody. It is how most of us began, though we do not say so.',
    ], by);
  }

  private committee(by: Speaker, asked = 0, score = 0): void {
    const question = QUESTIONS[asked];
    if (!question) return this.vote(score, by);
    this.world.menu({ title: question.ask, options: question.answers.map(({ label }, i) => ({ id: String(i), label, icon: 'next' })) }, choice => {
      const { reply, worth } = question.answers[Number(choice)];
      converse(this.world, [reply], by, () => this.committee(by, asked + 1, score + worth));
    }, { cancel: null, from: { at: by.at, speaker: 'The committee' } });
  }

  private vote(score: number, by: Speaker): void {
    const yes = elected(this.world.state, score);
    this.world.apply(state => did(yes ? join(state) : state, 'committee'));
    if (!yes) return converse(this.world, ['The committee thanks you, which is the bad one.', 'Come back another day. They forget everybody. It is their best quality.'], by);
    feel(this.world, { fun: 15, mood: 'happy', xp: { charm: 20 } });
    this.world.hud({ type: 'card', card: { kicker: 'The Verandah Club, since 1931', title: 'Elected', lines: ['Nine for, two asleep.', 'The barrier goes up for you now, always. The armchairs and the golf are free. The bathroom has a fire in it.'], icon: 'orchid', tone: 'gold', button: 'Wind the clock' } });
  }

  private armchair(): void {
    if (!enclaveOf(this.world.state).club.member) return this.world.speak('It looks back at me as if I had asked its salary.', 3400);
    pass(this.world, state => advanceMinutes(state, REST), () => {
      feel(this.world, { energy: 16, fun: 3 }, state => did(state, 'chair'));
      this.world.speak('Half an hour, and nobody asked me anything. I nearly told them something, just to hear it.', 4200);
    });
  }

  // --- An evening for a good cause ---

  private goodCauses(): void {
    const tonight = (state: SimState): boolean => charityNow(state) && !didIt(state, 'charity');
    this.talk.offer({ id: 'charity', who: 'rebello', icon: 'heart', label: () => 'Sit down for the charity evening', when: tonight, run: by => this.gala(by) });
  }

  private gala(by: Speaker): void {
    if (everDid(this.world.state, 'spoke')) return this.donate(['Tonight we are raising money for shade.', '> For whom?', 'For the trees. They have been standing in the sun for years.'], by);
    converse(this.world, [
      'Friends. Tonight is for Water. We have a film. It has a violin in it.', '> That is a very sad picture of a tap.', '> That is a very familiar picture of a tap.', '> That is our tap. That is Sonu. He is not crying, he has a cold.',
    ], by, () => this.stand(by));
  }

  private stand(by: Speaker): void {
    this.world.menu({ title: 'Forty people are looking kindly at a photograph of your lane', options: [
      { id: 'speak', label: 'Stand up and say something', icon: 'soc-tea' }, { id: 'eat', label: 'Eat the smallest food in the world, and say nothing', icon: 'plate' },
    ] }, id => {
      if (id === 'speak') return this.speech(by);
      feel(this.world, { fun: 2, energy: 4 }, state => did(state, 'charity'));
      this.world.speak('It was very good. It was one pea. I will say it next time.', 3600);
    }, { cancel: null, from: { at: by.at, speaker: by.name } });
  }

  private speech(by: Speaker): void {
    converse(this.world, ['> Good evening. I live there.', 'Oh.', '> I can tell you what it needs. It will be short.'], by, () => this.talk.hands.start({
      work: { verb: 'calls', count: 5 }, done: how => converse(this.world, [
        ...(how === 'spoilt' ? ['> I had this in a better order at home.'] : []), `> The tap leaks because of a washer. A washer is ${rupees(WASHER)}, with the man.`, '> And one tap for twenty-four houses is one tap. A second one would be nice. The pipe is already there.',
        '> The violin was good.', 'How much did we spend on the film, Mr. Treasurer?', 'I see. Well. Perhaps we should have asked somebody who drinks it.', 'Is there anybody in your lane who could come and check our figures?', '> There is one. You will regret it.',
      ], by, () => this.kantaComes(by)),
    }));
  }

  private kantaComes(by: Speaker): void {
    pass(this.world, state => advanceMinutes(did(state, 'spoke'), 40), () => {
      this.rooms.refresh();
      const find = (who: string) => ({ name: 'Kanta', at: this.rooms.find(who) ?? by.at });
      converse(this.world, ['kanta: Who bought twenty flower arrangements? For a tap?', 'It is a tradition, madam.', 'kanta: Next year the tradition is a pump. Write that down. No, you, the one with the moustache.', 'She is magnificent. Is she free on Thursdays?'], by, () => {
        feel(this.world, { fun: 14, mood: 'happy', xp: { charm: 15 } }, state => did(keep(respectBy(state, 8), 'second-tap'), 'charity'));
        this.world.hud({ type: 'card', card: { kicker: 'Raised this evening', title: 'A washer, a pipe and a second tap', lines: ['It took them one meeting, once somebody from the lane was in it.', 'Kanta has been put on the committee. She has asked for the accounts.'], icon: 'heart', tone: 'gold', button: 'Walk her home' } });
      }, find);
    });
  }

  private donate(says: readonly string[], by: Speaker): void {
    converse(this.world, says, by, () => this.world.menu({ title: 'A silver dish comes round, already half full so that nobody is first', options: [
      ...PLEDGES.map(cash => ({ id: String(cash), icon: 'cash' as const, label: `Put in ${rupees(cash)}`, disabled: !affords(this.world.state, { cash: -cash }) })), { id: '0', label: 'Pass the dish on, warmly', icon: 'next' as const },
    ] }, id => {
      const cash = Number(id);
      this.world.apply(state => did(applyEffects(state, { cash: -cash, fun: 6, xp: { charm: cash ? 6 : 2 } }), 'charity'));
      this.world.shout(cash ? 'How kind. The trees will hear of it.' : 'You have a very natural way with a dish.', by.at, by.name);
    }, { cancel: null, from: { at: by.at, speaker: by.name } }));
  }
}
