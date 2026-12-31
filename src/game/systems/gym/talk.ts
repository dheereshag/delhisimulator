import { rupees } from '../../format.ts';
import { didToday, keepRead, once } from '../../life/gym/membership.ts';
import { kindly, LINES, mannersBy, mayAsk, PEOPLE, questionOf, quiz, say, SCENES, sceneWith, wantsLetter, type PersonId, type Reply, type Scene } from '../../life/gym/people.ts';
import { HOUSES } from '../../life/gym/houses.ts';
import { coached, hireCoach, planDay, SPLIT_TASKS, startPlan } from '../../life/gym/training.ts';
import type { HouseId } from '../../life/gym.ts';
import { affords, applyEffects } from '../../life/effects.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import type { Point, World } from '../world.ts';

/** How long a line hangs in the air: long enough to be read twice. */
const reading = (words: string): number => 1800 + words.length * 48;

interface Ask { option: MenuOption; run: () => void }

/** Conversations with everybody on the floor. */
export class Talk {
  private readonly turns = new Map<PersonId, number>();

  constructor(private readonly world: World, private readonly house: HouseId, private readonly desk: () => void, private readonly spot: () => void) {}

  hear(who: PersonId, words: string, at: Point): void {
    this.world.shout(words, at, PEOPLE[who], reading(words));
  }

  with = (who: PersonId, at: Point): void => {
    if (who === 'farah') return this.headphones(at);
    const scene = sceneWith(this.world.state, who);
    if (scene) return this.play(who, scene, at);
    const asks = this.asks(who, at);
    if (!asks.length) return this.chat(who, at);
    const options = [...asks.map(({ option }) => option), { id: 'chat', label: 'Just say hello' }];
    this.world.menu({ title: PEOPLE[who], options }, id => {
      if (id === 'chat') this.chat(who, at);
      else asks.find(({ option }) => option.id === id)?.run();
    });
  };

  private play(who: PersonId, { says, replies }: Scene, at: Point): void {
    const options = replies.map(({ text }, i) => ({ id: String(i), label: text }));
    this.world.menu({ title: `“${says}”`, options }, id => this.reply(who, replies[Number(id)], at));
  }

  private reply(who: PersonId, reply: Reply, at: Point): void {
    const { world } = this;
    const last = (world.state.life.gym.scenes[who] ?? 0) + 1 === SCENES[who]!.length;
    const after = (): void => {
      this.hear(who, reply.back, at);
      if (last) world.audio.cue('quest', { volume: 0.08 });
    };
    if (reply.minutes) return world.pass(state => say(state, who, reply), after);
    world.apply(state => say(state, who, reply));
    after();
  }

  private chat(who: PersonId, at: Point): void {
    const turn = this.turns.get(who) ?? this.world.state.day;
    this.turns.set(who, turn + 1);
    this.hear(who, LINES[who][turn % LINES[who].length], at);
  }

  // --- Things only they can do ---

  private asks(who: PersonId, at: Point): Ask[] {
    if (who === 'hari' || who === 'tanvi') return this.trainer(who, at);
    if (who === 'kunal' || who === 'zoya') return [{ option: { id: 'desk', label: 'Membership', icon: 'gym-card' }, run: this.desk }];
    if (who === 'harish') return this.night(at);
    if (who === 'leela') return this.doctor(at);
    if (who === 'vicky' && this.world.state.life.gym.read.includes('vicky')) return [{ option: { id: 'spot', label: 'Stand behind him at the rack · 10 min', icon: 'gym-bar' }, run: this.spot }];
    return [];
  }

  private trainer(who: 'hari' | 'tanvi', at: Point): Ask[] {
    const { world, house } = this;
    const { state } = world;
    const price = HOUSES[house].coach;
    const due = planDay(state);
    const asks: Ask[] = [{
      option: { id: 'plan', label: due ? 'What is it today?' : 'Ask for a plan', icon: 'gym-book' },
      run: () => {
        if (!due) world.apply(startPlan);
        const today = planDay(world.state)!;
        this.hear(who, due ? `${SPLIT_TASKS[today]}. ${today === 'rest' ? 'I mean it.' : 'Then food. Then bed.'}` : 'Push, pull, legs, rest. Then again. The rest is not the gap between the days. It is one of the days.', at);
      },
    }];
    if (price && !coached(state)) asks.push({
      option: { id: 'coach', label: `Train with her today · ${rupees(price)} · +10% from every set`, icon: 'gym-whistle', disabled: !affords(state, { cash: -price }) },
      run: () => {
        world.apply(current => hireCoach(current, house));
        world.audio.play('cash');
        this.hear(who, 'Good. I count, you breathe. Do not swap.', at);
      },
    });
    return asks;
  }

  private night(at: Point): Ask[] {
    const asks: Ask[] = [{ option: { id: 'desk', label: 'Membership', icon: 'gym-card' }, run: this.desk }];
    if (mayAsk(this.world.state)) asks.unshift({ option: { id: 'quiz', label: 'Ask him a question from the book', icon: 'gym-book' }, run: () => this.ask(at) });
    return asks;
  }

  private ask(at: Point): void {
    const { world } = this;
    const { asks, answers } = questionOf(world.state);
    const turn = world.state.day % answers.length;
    const order = answers.map((_, i) => (i + turn) % answers.length);
    world.menu({ title: `“You first. ${asks}”`, options: order.map(i => ({ id: String(i), label: answers[i] })) }, id => {
      const right = id === '0';
      world.apply(state => quiz(state, right));
      world.audio.cue(right ? 'quest' : 'error', { volume: 0.06 });
      this.hear('harish', right ? 'Correct. I would have got that. I think I would have got that.' : `The book says “${answers[0].toLowerCase()}”. I had it wrong as well. Now we both have it.`, at);
    });
  }

  private doctor(at: Point): Ask[] {
    const { world } = this;
    const asks: Ask[] = [];
    if (!didToday(world.state, 'sit')) asks.push({
      option: { id: 'sit', label: 'Sit too · 10 min' },
      run: () => world.pass(state => once(applyEffects(advanceMinutes(state, 10), { fun: 6, energy: 3 }), 'sit'), () => this.hear('leela', '…', at)),
    });
    if (wantsLetter(world.state)) asks.push({
      option: { id: 'letter', label: 'Ask for a letter, for clause 9', icon: 'gym-paper' },
      run: () => {
        world.apply(state => keepRead(state, 'letter'));
        world.toast('A letter from a doctor', { text: 'Now a TwentyFour membership can be frozen.', icon: 'gym-paper', tone: 'good' });
        this.hear('leela', '“To whom it may concern. He should rest. So should whoever is reading this.” There.', at);
      },
    });
    return asks;
  }

  /** She came here to be left alone, and it is the one thing nobody gives her. */
  private headphones(at: Point): void {
    const { world } = this;
    world.menu({ title: 'Farah has headphones on.', options: [{ id: 'leave', label: 'Leave her in peace' }, { id: 'tip', label: 'Offer a tip about her form' }] }, id => {
      if (id === 'leave') {
        world.apply(state => kindly(state, 'peace', 2));
        return;
      }
      world.apply(state => applyEffects(mannersBy(state, -12), { fun: -4 }));
      world.audio.cue('error', { volume: 0.05 });
      this.hear('farah', 'I have a trainer. She is over there, and she is looking at you.', at);
    }, { cancel: null });
  }
}
