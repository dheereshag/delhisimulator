import type Phaser from 'phaser';
import { registerAtlas } from '../art/landmarks/atlas.ts';
import type { Tone } from '../bridge.ts';
import { SKINS } from '../life/look.ts';
import { OUTFITS } from '../config.ts';
import { Minigame } from './base.ts';
import { dinnerSprites, paintRoom, SPOON } from './dinner/art.ts';
import { Manners, PATIENCE, POISE, QUIET, SECOND, type Bite, type Verdict } from './dinner/manners.ts';
import { hints, SERVED, SPOONS } from './dinner/table.ts';
import { canvas } from './gym/picture.ts';

type Image = Phaser.GameObjects.Image;
const ATLAS = 'enclave-dinner';
const CROWD = 'enclave-life';
const GAP = 31;
const [INK, PAPER, GOOD, PINK] = [0x1d1719, 0xfff6e2, 0x7fc06a, 0xc8447f];
const BAR = { w: 120, h: 8 } as const;

const SAID: Record<Verdict, readonly [shout: string, tone: Tone, line: string]> = {
  perfect: ['PERFECT', 'gold', 'Percival has raised one eyebrow by one millimetre. It is applause.'], good: ['CORRECT', 'good', 'Nobody looked. That is the whole aim.'],
  copied: ['TOGETHER', 'good', 'She saw you see her. They will never speak of it.'], wrong: ['WRONG SPOON', 'bad', 'Somewhere behind you, a fork was put down.'], late: ['TOO LATE', 'bad', 'It has been taken away, still hoping.'],
};
const HEARD: Record<Bite, string> = { neat: 'Eaten, under cover of a joke about sailing.', heard: 'Everybody stopped talking at once. The slurp did not.' };
/** Whoever sits across, and who talks while he eats. */
const GUESTS = [['blazer', -128], ['shirin', 0], ['tennis', 128]] as const;

/** Six courses at the Palmyra. The food is the easy part. */
export class Dinner extends Minigame {
  private meal!: Manners;
  private spoons: Image[] = [];
  private mine!: Image;
  private hers!: Image;
  private dish!: Image;
  private lid!: Image;
  private guests: Image[] = [];
  private pen!: Phaser.GameObjects.Graphics;
  private left = 0;
  private row = 0;
  private words = '';
  private view = '';

  constructor() {
    super('dinner');
  }

  protected begin(): void {
    Object.assign(this, { spoons: [], guests: [], words: '', view: '' });
    this.meal = new Manners(Math.random);
    this.cameras.main.setBackgroundColor(0xf3ecdc).setRoundPixels(true);
    this.lay();
    for (const [keys, way] of [['A LEFT', -1], ['D RIGHT', 1]] as const) this.press(keys, () => { if (this.meal.move(way)) this.audio.cue('tick', { volume: 0.06 }); });
    this.press('E SPACE ENTER', () => this.answer());
    this.audio.bed('crowd', 0.05);
    this.events.once('shutdown', () => this.audio.quiet());
    this.tell();
  }

  private lay(): void {
    const { width, height } = this.scale;
    const edge = Math.round(height * 0.46);
    const middle = Math.round(width / 2);
    registerAtlas(this, ATLAS, dinnerSprites(SKINS[this.state.life.body.look.skin], OUTFITS[this.state.outfit].shirt), 512);
    this.add.image(0, 0, canvas(this, 'dinner-room', paintRoom(width, height, edge))).setOrigin(0);
    this.guests = GUESTS.map(([who, x]) => this.add.image(middle + x, edge + 16, CROWD, who + ':0').setOrigin(0.5, 1).setScale(2).setCrop(0, 0, 18, 17).setDepth(1));
    this.add.image(middle + 66, edge + 10, CROWD, 'percival:0').setOrigin(0.5, 1).setScale(2).setCrop(0, 0, 18, 20).setDepth(0.5);
    this.left = middle - Math.round((SPOONS.length - 1) * GAP / 2);
    this.row = height - 40;
    this.spoons = SPOONS.map((_, i) => this.add.image(this.left + i * GAP, this.row, ATLAS, `spoon-${i}:0`).setOrigin(0.5, 1).setDepth(5));
    this.dish = this.add.image(middle, edge + 48, ATLAS, 'cloche:0').setOrigin(0.5, 1).setDepth(4);
    this.lid = this.add.image(middle, edge + 50, ATLAS, 'cloche:0').setOrigin(0.5, 1).setDepth(6);
    this.mine = this.add.image(0, 0, ATLAS, 'mine:0').setOrigin(0.5, 0).setDepth(8);
    this.hers = this.add.image(0, 0, ATLAS, 'hers:0').setOrigin(0.5, 1).setFlipY(true).setDepth(7);
    this.pen = this.add.graphics().setDepth(9);
    this.serve();
  }

  protected score(): number {
    return this.meal.score;
  }

  /** Off with the lid, which goes up and away like a thought. */
  private serve(): void {
    this.dish.setFrame(`dish-${this.meal.course.dish}:0`);
    this.lid.setY(this.dish.y + 2).setAlpha(1);
    this.tweens.add({ targets: this.lid, y: this.dish.y - 46, alpha: 0, delay: 350, duration: 420, ease: 'Quad.easeOut' });
    this.audio.cue('bell', { volume: 0.07, rate: 1.6 });
    this.words = this.meal.course.say;
  }

  private answer(): void {
    const { phase } = this.meal;
    if (phase !== 'choose' && phase !== 'eat') return;
    this.meal.press();
    if (phase === 'choose') this.judge(this.meal.last!);
    else this.words = HEARD[this.meal.bite!];
    if (phase === 'eat') this.audio.cue(this.meal.bite === 'neat' ? 'tick' : 'slurp', { volume: 0.14 });
    this.tell();
  }

  private judge(verdict: Verdict): void {
    this.words = SAID[verdict][2];
    this.audio.cue(verdict === 'wrong' || verdict === 'late' ? 'groan' : 'pop', { volume: 0.1 });
  }

  update(_time: number, delta: number): void {
    const { meal } = this;
    if (meal.phase !== 'over' && meal.step(Math.min(delta / 1000, 0.05))) this.turn();
    this.hands();
    this.chatter();
    this.tell();
  }

  private turn(): void {
    if (this.meal.phase === 'after') this.judge('late');
    else if (this.meal.phase === 'choose') this.serve();
    else this.finish({ finished: true, won: this.meal.won, score: this.meal.score });
  }

  private hands(): void {
    const { hand, phase, herHand, course } = this.meal;
    const eating = phase === 'eat';
    const x = eating ? this.dish.x + 14 : this.left + hand * GAP;
    const y = eating ? this.dish.y - 8 : this.row - 16;
    this.mine.setPosition(this.mine.x + (x - this.mine.x) * 0.35, this.mine.y + (y - this.mine.y) * 0.35);
    this.spoons.forEach((spoon, i) => spoon.setY(this.row - (i === hand && phase === 'choose' ? 7 : 0)).setAlpha(phase !== 'choose' && i === hand ? 0.35 : 1).setTint(phase === 'after' && i === course.spoon && this.meal.last === 'wrong' ? 0xffe08a : 0xffffff));
    this.hers.setVisible(herHand !== null).setPosition(this.left + (herHand ?? 0) * GAP, this.row - SPOON.h + 12);
  }

  /** While they laugh nobody listens, and the bar is green where they laugh. */
  private chatter(): void {
    const { meal } = this;
    const loud = meal.phase === 'eat' && Math.abs(meal.chatter) < QUIET;
    for (const [i, guest] of this.guests.entries()) guest.setY(this.dish.y - 32 - (loud && (this.time.now / 90 + i | 0) % 2 ? 2 : 0));
    this.pen.clear();
    if (meal.phase !== 'eat') return;
    const [x, y] = [Math.round(this.scale.width / 2 - BAR.w / 2), this.dish.y - 42];
    const at = (share: number): number => x + Math.round((share + 1) / 2 * BAR.w);
    this.pen.fillStyle(INK).fillRect(x - 2, y - 2, BAR.w + 4, BAR.h + 4).fillStyle(0x6b5a52).fillRect(x, y, BAR.w, BAR.h);
    this.pen.fillStyle(GOOD).fillRect(at(-QUIET), y, at(QUIET) - at(-QUIET), BAR.h).fillStyle(PAPER).fillRect(at(meal.chatter) - 2, y - 4, 4, BAR.h + 8).fillStyle(PINK).fillRect(at(meal.chatter) - 1, y - 3, 2, BAR.h + 6);
  }

  private clue(): string {
    const { meal } = this;
    const [first, second] = hints(meal.course, meal.at % 2 === 1);
    return meal.clock < SECOND ? `Perhaps ${first}, sir.` : `Perhaps ${first}, sir. ${second[0].toUpperCase()}${second.slice(1)}.`;
  }

  /** The words change with the minute hand, and the page only hears about it when they do. */
  private tell(): void {
    const { meal } = this;
    const choosing = meal.phase === 'choose';
    const [shout, tone] = meal.phase === 'eat' || meal.phase === 'after' ? SAID[meal.last!] : ['', 'info' as Tone];
    const left = Math.max(0, Math.ceil((1 - meal.clock / PATIENCE) * 20) / 20);
    const hint = choosing ? `“${this.words}” “${this.clue()}”  ·  A and D to choose, E to take it` : meal.phase === 'eat' ? 'E to eat, while they are laughing' : this.words;
    const view = {
      title: meal.course.name, shout, tone, hint, stats: [['Course', `${meal.at + 1} of ${SERVED}`], ['Poise', `${meal.poise} of ${POISE}`], ['Manners', String(meal.score)]] as const,
      meters: choosing ? [{ label: 'Patience', value: left, tone: left < 0.35 ? 'bad' as const : 'info' as const }] : [],
    };
    const key = JSON.stringify(view);
    if (key === this.view) return;
    this.view = key;
    this.hud(view);
  }
}
