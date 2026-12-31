import type Phaser from 'phaser';
import { FLOOR, paintInterview } from '../../art/officeFloors.ts';
import { answerWorth, applicationAt, ceiling, finishInterview, firstImpression, hourly, interviewNow, PASS, settlePay, SKILL, type Application } from '../../career.ts';
import { levelFor, QUESTIONS, REFERENCE, type Question } from '../../careerQuiz.ts';
import { COMPANIES, type CompanyId } from '../../companies.ts';
import { rupees } from '../../format.ts';
import { tasteFor } from '../../life/office/mood.ts';
import { BOSSES } from '../../life/office/people.ts';
import { patchOffice } from '../../life/office/state.ts';
import { gain, mastery } from '../../life/skills.ts';
import { STAGES } from '../../places.ts';
import { advanceMinutes } from '../../simulation.ts';
import { registerSprite } from '../../textures.ts';
import { dayRoll } from '../../weather.ts';
import type { World } from '../world.ts';
import { CAREER_CENTRE, hall } from './plan.ts';
import { pass, perform, type Line } from './script.ts';
import { Staff } from './staff.ts';

const MINUTES = 40;
const ASKED = { talk: 3, skill: 2 } as const;
const TABLE = hall({ x: 340, y: 172 });
const CHAIR = hall({ x: 340, y: 196 });

/** What a face does, from cold to warm. */
const FACES = [
  { from: 0, says: 'Looks at the clock' }, { from: 30, says: 'Turns the pen over' }, { from: 48, says: 'Listens' }, { from: PASS, says: 'Leans forward' }, { from: 80, says: 'Has put the pen down' },
] as const;
const GOOD = ['Ha. Go on.', 'That is the first honest answer today.', 'I am writing that down.', 'Hm! Yes.'] as const;
const POOR = ['I see.', 'We had one like that before.', 'Mm.', 'Interesting. In a way.'] as const;

function draw<T>(list: readonly T[], count: number, seed: number): T[] {
  return list.map((one, i) => ({ one, order: dayRoll(seed, 400 + i) })).sort((a, b) => a.order - b.order).slice(0, count).map(({ one }) => one);
}

/** A small room above the Career Centre: one table, two chairs, and somebody making up their mind. */
export class Interview {
  private readonly world: World;
  private room: Phaser.GameObjects.Image[] = [];
  private host: Staff | null = null;
  private job!: Application;
  private mood = 0;
  private questions: Question[] = [];
  private raise = 0;
  private pushes = 0;

  constructor(world: World) {
    this.world = world;
  }

  /** From the door of the Career Centre. False when nobody is waiting for him. */
  open(): boolean {
    const job = interviewNow(this.world.state);
    if (!job) return false;
    this.job = job;
    pass(this.world, (state) => patchOffice(state, { room: 'interview' }), () => this.enter());
    return true;
  }

  /** A game saved in the middle of the talk finds him at the door again. The talk goes on where it stopped. */
  resume(): void {
    this.world.apply((state) => patchOffice(state, { room: null }));
    this.world.teleport(CAREER_CENTRE.x, CAREER_CENTRE.y);
  }

  update(dt: number): void {
    this.host?.update(dt);
  }

  private get company(): CompanyId { return this.job.company; }
  private get boss(): typeof BOSSES[CompanyId] { return BOSSES[this.company]; }
  private line(text: string): Line { return { text, by: { at: this.host!.at, name: this.boss.name } }; }

  private enter(): void {
    const { scene } = this.world;
    const [x, y] = STAGES.hall.rect;
    registerSprite(scene, 'interview-room', { w: FLOOR.w, h: FLOOR.h, draw: paintInterview });
    this.room = [
      scene.add.image(x, y, 'interview-room', 0).setOrigin(0).setDepth(1),
      scene.add.image(TABLE.x, TABLE.y, 'interview-table', 0).setOrigin(0.5, 1).setDepth(TABLE.y),
      scene.add.image(CHAIR.x, CHAIR.y + 5, 'chair', 0).setOrigin(0.5, 1).setDepth(CHAIR.y + 1),
    ];
    this.host = new Staff(this.world, { id: 'boss-' + this.company, name: this.boss.name, look: this.boss.look }, { x: TABLE.x, y: TABLE.y - 16 });
    this.world.teleport(CHAIR.x, CHAIR.y);
    this.world.player.setFrame(12);
    this.begin();
  }

  private begin(): void {
    const { state } = this.world;
    const { mood, notes } = firstImpression(state, this.job);
    const { talk } = state.life.office;
    const begun = talk?.company === this.company && talk.day === state.day ? talk : null;
    this.mood = begun?.mood ?? mood;
    this.questions = this.pick().slice(begun?.answered ?? 0);
    this.meter(notes[0]);
    const greeting = `${this.boss.name}, ${COMPANIES[this.company].name}. Sit. That chair is the good one.`;
    perform(this.world, [this.line(greeting), ...notes.slice(0, 2).map((text) => ({ text: text + '.' }))], () => this.next());
  }

  private pick(): Question[] {
    const { day, career } = this.world.state;
    const { talk, skill } = QUESTIONS[levelFor(this.job.rank)];
    const seed = day * 7 + this.job.minute;
    const talks = draw(talk, ASKED.talk, seed);
    const reference = career.record === 'clean' ? null : REFERENCE[career.record];
    if (reference) talks[2] = reference;
    const skills = draw(skill, ASKED.skill, seed + 1);
    return [talks[0], skills[0], talks[1], skills[1], talks[2]];
  }

  private meter(detail?: string): void {
    const face = [...FACES].reverse().find(({ from }) => this.mood >= from)!;
    this.world.track('office-interview', {
      title: this.boss.name, detail: detail ?? face.says, progress: this.mood / 100, tone: this.mood >= PASS ? 'good' : this.mood < 40 ? 'bad' : 'info', icon: 'job', order: 0,
    });
  }

  // --- Questions ---

  private next(): void {
    const question = this.questions.shift();
    if (!question) return this.verdict();
    const options = question.answers.map((answer, i) => ({ id: String(i), label: typeof answer === 'string' ? answer : answer.text }));
    this.world.menu({ title: question.text, options }, (id) => this.answer(question, Number(id)), { cancel: null, from: { at: this.host!.at, speaker: this.boss.name } });
  }

  private answer(question: Question, i: number): void {
    const worth = question.kind === 'skill' ? (i === question.correct ? SKILL.right : SKILL.wrong) : answerWorth(tasteFor(this.company, question.answers[i].manner));
    this.mood = Math.max(0, Math.min(100, this.mood + worth));
    this.keep();
    const good = worth > 4;
    this.world.audio.cue(good ? 'pop' : 'tick');
    this.world.float(`${worth > 0 ? '+' : '−'}${Math.abs(worth)}`, worth > 0 ? 'good' : 'bad', { x: TABLE.x + 34, y: TABLE.y - 24 });
    this.meter();
    const lines = good ? GOOD : POOR;
    const reply = question.kind === 'skill' && !good ? question.hint : lines[(this.questions.length + i) % lines.length];
    perform(this.world, [this.line(reply)], () => this.next());
  }

  private keep(): void {
    const { company, mood, questions } = this;
    const talk = { company, day: this.world.state.day, mood, answered: ASKED.talk + ASKED.skill - questions.length };
    this.world.apply((state) => patchOffice(state, { talk }));
  }

  private verdict(): void {
    const { company, mood } = this;
    const got = mood >= PASS;
    this.world.apply((state) => gain(finishInterview(advanceMinutes(state, MINUTES), company, mood), 'charm', got ? 14 : 8));
    if (!got) {
      const close = mood > PASS - 10;
      return perform(this.world, [this.line(close ? 'It was close. I will tell you what I tell my son: iron the shirt, answer the question.' : 'Thank you for coming. We will be in touch. That means no.')], () => this.leave());
    }
    this.world.audio.cue('level-up');
    const pay = hourly(company, this.job.rank);
    perform(this.world, [this.line('I have seen enough. We would like to have you.'), this.line(`We thought of ${rupees(pay)} an hour.`)], () => this.haggle());
  }

  // --- The part where nobody speaks first ---

  private get most(): number {
    return ceiling(this.world.state, this.company, this.mood);
  }

  private haggle(): void {
    const pay = hourly(this.company, this.job.rank, this.raise);
    const near = this.most - this.raise;
    const sign = this.pushes === 0 ? 'The pen lies on the paper.' : near < 4 ? 'The cap goes back on the pen. Slowly.' : near < 9 ? 'The pen taps. Twice.' : 'The pen has not moved.';
    this.world.menu({ title: `${sign} ${rupees(pay)} an hour${this.raise ? `, ${this.raise}% above the usual` : ''}`, options: [
      { id: 'take', label: `Shake hands on ${rupees(pay)}` },
      { id: 'small', label: 'A little more · +4%' }, { id: 'big', label: 'A good deal more · +9%' },
      { id: 'quiet', label: 'Say nothing. Look at the pen', disabled: this.pushes < 0 },
    ] }, (id) => this.push(id), { cancel: null, from: { at: this.host!.at, speaker: this.boss.name } });
  }

  private push(id: string): void {
    if (id === 'take') return this.settle(this.raise, 'Good. I thought you would never stop. I would have gone on too.');
    if (id === 'quiet') return this.silence();
    const wanted = this.raise + (id === 'small' ? 4 : 9);
    this.pushes++;
    if (wanted > this.most) {
      return this.settle(Math.floor(this.raise / 2), 'No. That was the top, and you have climbed over it. This is what is left.');
    }
    this.raise = wanted;
    this.world.apply((state) => settlePay(state, this.company, wanted));
    this.world.audio.cue('coin', { volume: 0.06 });
    perform(this.world, [this.line(wanted > this.most - 4 ? 'You are expensive. Fine. That one hurt.' : 'Hm. All right.')], () => this.haggle());
  }

  /** Works once, if there is anything left to give. Four seconds is a long time in a small room. */
  private silence(): void {
    const gives = Math.min(5, this.most - this.raise);
    this.pushes = -99;
    this.world.occupy(true);
    this.world.speak('…', 3800);
    this.world.scene.time.delayedCall(4000, () => {
      this.raise += Math.max(0, gives);
      const lines = gives > 1 ? [this.line(`Why are you looking at me like that. Fine. ${gives}% more.`)] : [this.line('I have four children. I can do this all day.')];
      perform(this.world, lines, () => this.haggle());
    });
  }

  private settle(raise: number, words: string): void {
    this.world.apply((state) => settlePay(state, this.company, raise));
    this.world.audio.cue('stamp');
    perform(this.world, [this.line(words)], () => {
      const { name } = COMPANIES[this.company];
      this.leave();
      this.world.toast(`Offer from ${name}`, { text: `${rupees(hourly(this.company, this.job.rank, raise))} an hour. Sign it in the Work app within three days.`, tone: 'gold', icon: 'job' });
    });
  }

  private leave(): void {
    const { company } = this;
    pass(this.world, (state) => patchOffice(state, { room: null }), () => {
      this.clear();
      this.world.track('office-interview', null);
      this.world.teleport(CAREER_CENTRE.x, CAREER_CENTRE.y);
      const offer = applicationAt(this.world.state, company);
      if (!offer) this.world.speak(mastery(this.world.state, 'charm') > 0.4 ? 'Their loss. And mine, until Thursday.' : 'Next one. There is always a next one.', 3200);
    });
  }

  clear(): void {
    for (const one of this.room) one.destroy();
    this.host?.destroy();
    this.room = [];
    this.host = null;
    [this.raise, this.pushes] = [0, 0];
  }
}
