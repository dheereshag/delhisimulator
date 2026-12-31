import type Phaser from 'phaser';
import { bossOf } from '../../life/office/mood.ts';
import { pick } from '../../life/office/lines.ts';
import { nameOf, warm } from '../../life/office/people.ts';
import { credit } from '../../life/office/standing.ts';
import { patchToday, tick, todayOf } from '../../life/office/state.ts';
import { present } from '../../life/office/day.ts';
import { mastery } from '../../life/skills.ts';
import { applyWork } from '../../simulation.ts';
import { dayRoll } from '../../weather.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';
import type { BossTalk } from './boss.ts';
import { onGoOn, pass } from './script.ts';

const MINUTES = 45;
const ROUNDS = 3;
/** Seconds each topic lasts, and where in it everybody breathes in. */
const LENGTH = 4.4;
const GAP = { from: 0.52, wide: 0.17 } as const;
const BAR = { w: 92, h: 7 } as const;

/** Three behind the table, two with their backs to us, and the boss at the head of it. */
const SEATS = [{ x: -15, y: -20, frame: 0 }, { x: 0, y: -21, frame: 0 }, { x: 15, y: -20, frame: 0 }, { x: -9, y: 7, frame: 3 }, { x: 9, y: 7, frame: 3 }] as const;
const HEAD = { x: -31, y: -4, frame: 9 } as const;

const TOPICS = [
  'So. The thing we said last time. Where are we with the thing?', 'I made forty slides. I will read them to you.', 'The client loves it. He wants everything different.', 'We need to be more agile. Who has the form for that?',
  'Can everybody see my screen? That is my cat.', 'Let us park this. Next to the other things we parked.', 'I have a question which is more of a comment.', 'Quick round. Everybody one sentence. I will start. First of all,',
] as const;
const USEFUL = ['What if we ask the client which half he means?', 'We can drop slide nine to forty. Nobody will cry.', 'It is one line in one file. I can show you.', 'Then we do the small one first and see who notices.'] as const;
const TASKS = ['And who writes this up?', 'Somebody should ring them. Today.', 'Who can own this?', 'We need one person for the spreadsheet.'] as const;

/** Forty-five minutes around a table. The trick is the pause; the second trick is the end. */
export class Meeting {
  running = false;
  private readonly world: World;
  private readonly boss: BossTalk;
  private at: Point = { x: 0, y: 0 };
  private bar: Phaser.GameObjects.Graphics | null = null;
  private clock = 0;
  private round = 0;
  private gap = 0;
  private spoken = false;
  private deaf = (): void => {};
  private score = 0;
  private readonly heads: (id: string) => Phaser.GameObjects.Image;
  /** Everybody around the table while their chairs are empty, the boss last. */
  private guests: Phaser.GameObjects.Image[] = [];
  private away: Phaser.GameObjects.Image[] = [];

  constructor(world: World, boss: BossTalk, heads: (id: string) => Phaser.GameObjects.Image) {
    this.world = world;
    this.boss = boss;
    this.heads = heads;
  }

  start(at: Point): void {
    this.at = at;
    this.world.occupy(true);
    this.world.teleport(at.x + 30, at.y - 4);
    this.world.player.setFrame(6);
    this.deaf = onGoOn(this.world, this.onKey);
    this.bar = this.world.scene.add.graphics().setDepth(DEPTH_GLOW);
    [this.round, this.score, this.running] = [0, 0, true];
    this.gather();
    this.topic();
  }

  private gather(): void {
    const { scene, state } = this.world;
    const people = present(state).slice(0, SEATS.length).map((id) => this.heads(id));
    this.away = [...people, this.boss.at() as Phaser.GameObjects.Image];
    this.guests = this.away.map(({ texture }, i) => {
      const place = i === people.length ? HEAD : SEATS[i];
      const y = this.at.y + place.y;
      return scene.add.image(this.at.x + place.x, y, texture.key, place.frame).setOrigin(0.5, 1).setDepth(y);
    });
  }

  private disperse(): void {
    for (const guest of this.guests) guest.destroy();
    for (const one of this.away) one.setVisible(true);
    [this.guests, this.away] = [[], []];
  }

  /** Somebody begins to talk. Somewhere in it there will be a breath. */
  private topic(): void {
    const { day } = this.world.state;
    const people = present(this.world.state);
    const words = TOPICS[(day * 3 + this.round) % TOPICS.length];
    const who = this.round === 0 ? null : people[(day + this.round) % people.length];
    this.gap = GAP.from + dayRoll(day, 300 + this.round) * 0.28;
    [this.clock, this.spoken] = [0, false];
    if (who) this.world.shout(words, this.guests[people.indexOf(who)], nameOf(who), LENGTH * 1000);
    else this.world.shout(words, this.head, bossOf(this.world.state).name, LENGTH * 1000);
    if (this.round === 0) this.world.toast('Speak in the pause', { text: 'E when the marker is in the light part. Or say nothing. Both are a style.' });
    this.tally();
  }

  private get head(): Phaser.GameObjects.Image { return this.guests.at(-1)!; }

  /** Takes the place of the reminder that sent him to the table. */
  private tally(): void {
    const heard = this.score > 0 ? `Heard ${this.score === 1 ? 'once' : `${this.score} times`}` : 'E in the pause';
    this.world.track('office-part', { title: `Meeting · ${this.round + 1} of ${ROUNDS}`, detail: heard, tone: this.score > 0 ? 'good' : 'info', icon: 'notes', order: 2, alone: true });
  }

  private get width(): number {
    return GAP.wide + mastery(this.world.state, 'charm') * 0.08;
  }

  update(dt: number): void {
    if (!this.running || !this.bar) return;
    this.clock += dt / LENGTH;
    this.draw();
    for (const one of this.away) one.setVisible(false);
    if (this.clock < 1) return;
    if (++this.round < ROUNDS) return this.topic();
    this.running = false;
    this.deaf();
    this.bar.destroy();
    this.bar = null;
    this.closing();
  }

  private readonly onKey = ({ repeat }: KeyboardEvent): void => {
    if (!repeat && this.running && !this.spoken && this.clock > 0.08) this.speak();
  };

  /** Below the table, where nobody's words get in its way. */
  private get gauge(): Point { return { x: this.at.x, y: this.at.y + 40 }; }

  private draw(): void {
    const { x, y } = this.at;
    const [left, top] = [x - BAR.w / 2, y + 16];
    this.bar!.clear().fillStyle(0x1d1719, 0.9).fillRect(left - 2, top - 2, BAR.w + 4, BAR.h + 4)
      .fillStyle(0x6a5a4a).fillRect(left, top, BAR.w, BAR.h)
      .fillStyle(this.spoken ? 0x9a8f78 : 0xf0dc9e).fillRect(left + BAR.w * this.gap, top, BAR.w * this.width, BAR.h)
      .fillStyle(0xd4524a).fillRect(left + BAR.w * Math.min(1, this.clock) - 1, top - 2, 3, BAR.h + 4);
  }

  private speak(): void {
    this.spoken = true;
    const early = this.clock < this.gap;
    const late = this.clock > this.gap + this.width;
    if (!early && !late) {
      this.score++;
      this.world.audio.cue('pop');
      this.world.float('Heard', 'good', this.gauge);
      this.tally();
      return this.world.speak(USEFUL[(this.world.state.day + this.round) % USEFUL.length], 2200);
    }
    this.score -= early ? 1 : 0;
    this.world.audio.cue('error', { volume: 0.05 });
    this.world.float(early ? 'Interrupted' : 'Too late', 'bad', this.gauge);
    this.world.speak(early ? 'Sorry. No, you. No, please, you.' : 'I was going to say that.', 1800);
  }

  /** The end of every meeting: a task looks for an owner. */
  private closing(): void {
    this.world.occupy(false);
    const { state } = this.world;
    const people = present(state);
    const other = people[(state.day + 1) % people.length];
    this.world.menu({ title: pick(TASKS, dayRoll(state.day, 311)), options: [
      { id: 'take', label: 'I will · One more ticket promised today, the boss remembers' },
      { id: 'ask', label: 'What is it for? · Charm decides' },
      { id: 'other', label: `${nameOf(other)} is so good at those · ${nameOf(other)} will remember` },
      { id: 'lace', label: 'Tie a shoelace · Slow, thorough' },
    ] }, (id) => this.answer(id, other), { cancel: null, from: { at: this.head, speaker: bossOf(state).name } });
  }

  private answer(id: string, other: string): void {
    const caught = Math.random() < 0.4 - mastery(this.world.state, 'charm') * 0.2;
    const lucky = Math.random() < 0.45 + mastery(this.world.state, 'charm') * 0.4;
    const mine = id === 'take' || (id === 'lace' && caught) || (id === 'ask' && !lucky);
    pass(this.world, (state) => {
      this.disperse();
      let next = tick(applyWork(state, MINUTES), 'meeting');
      if (this.score > 0) next = warm(credit(next, 'spoke'), 'boss', this.score * 12);
      if (this.score < 0) next = warm(next, 'boss', this.score * 8);
      if (mine) next = warm(patchToday(next, { promised: Math.min(5, todayOf(next).promised + 1) }), 'boss', id === 'take' ? 30 : 5);
      return id === 'other' ? warm(next, other, -25) : next;
    }, () => this.after(id, mine, other));
  }

  private after(id: string, mine: boolean, other: string): void {
    if (id === 'take') return this.boss.say('Good. You see? That is how it is done. By him.');
    if (id === 'other') return this.world.shout('I heard that. I hear everything. I sit next to you.', this.heads(other), nameOf(other), 3600);
    if (mine) return this.boss.say(id === 'lace' ? 'You, with the shoe. Thank you for volunteering.' : 'A good question. You can find out.');
    this.world.speak(id === 'lace' ? 'When he comes up again, somebody else owns it.' : 'Nobody knows what it is for. It has been cancelled. A small cheer.', 3600);
  }
}
