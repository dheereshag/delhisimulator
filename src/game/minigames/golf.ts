import type Phaser from 'phaser';
import { registerAtlas } from '../art/landmarks/atlas.ts';
import type { Tone } from '../bridge.ts';
import { dayRoll } from '../weather.ts';
import { Minigame } from './base.ts';
import { canvas } from './gym/picture.ts';
import { COURSE, PAR, SHEET, type Hole, type Point } from './golf/course.ts';
import { golfSprites, paintHole } from './golf/paint.ts';
import { along, angleTo, bounce, distance, fly, lieAt, MOST, nameOf, needed, peacockAt, pecks, putt, REACH, roll, type Flight, type Rolling, type Swing, type Wind } from './golf/rules.ts';

type Image = Phaser.GameObjects.Image;
/** What the keys mean at the moment. */
type Step = 'aim' | 'power' | 'timing' | 'flight' | 'roll' | 'between';

const ATLAS = 'enclave-golf';
const CROWD = 'enclave-life';
const TURN = 0.85;
/** Seconds for the bar to fill, and to come back to the mark. */
const FILL = 1.15;
const FALL = 0.55;
const WAIT = 1.7;
const [INK, PAPER, GOLD, GOOD, SOFT] = [0x1d1719, 0xfff6e2, 0xf0c84a, 0x7fc06a, 0xffffff];
const BAR = { w: 132, h: 9 } as const;
/** Where on the bar the club has to come round again. */
const MARK = 0.1;
const BREEZE = ['Light', 'Fresh', 'Strong'] as const;
const SPOTS: Record<string, string> = { sand: 'Sand. It is quite nice sand.', rough: 'In the long grass.', fairway: 'On the short grass.', green: 'On the green.' };

/** Three holes with somebody else’s clubs, and a man who has never been asked to swing one. */
export class Golf extends Minigame {
  private hole!: Hole;
  private index = 0;
  private total = 0;
  private strokes = 0;
  private step: Step = 'between';
  private at: Point = { x: 0, y: 0 };
  private aim = 0;
  private power = 0;
  private timing = 0;
  private clock = 0;
  private wind: Wind = { angle: 0, force: 0 };
  private flight: Flight | null = null;
  private rolling: Rolling | null = null;
  private pecked = false;
  private holeThings: Image[] = [];
  private ball!: Image;
  private shade!: Image;
  private flag!: Image;
  private bird!: Image;
  private me!: Image;
  private caddie!: Image;
  private pen!: Phaser.GameObjects.Graphics;
  private keys!: Record<'a' | 'd' | 'left' | 'right', Phaser.Input.Keyboard.Key>;
  private hint = '';
  private shout: { text: string; tone: Tone } = { text: '', tone: 'info' };
  private rolls = 0;

  constructor() {
    super('golf');
  }

  protected begin(): void {
    Object.assign(this, { index: 0, total: 0, clock: 0, rolls: 0, holeThings: [], flight: null, rolling: null, shout: { text: '', tone: 'info' } });
    registerAtlas(this, ATLAS, golfSprites);
    this.cameras.main.setBackgroundColor(0x2f5f3e).setRoundPixels(true);
    const { width, height } = this.scale;
    this.cameras.main.setScroll(Math.round((SHEET.w - width) / 2), Math.round((SHEET.h - height) / 2));
    this.keys = this.input.keyboard!.addKeys({ a: 'A', d: 'D', left: 'LEFT', right: 'RIGHT' }, false) as typeof this.keys;
    this.audio.bed('birds', 0.1);
    this.events.once('shutdown', () => this.audio.quiet());
    this.actors();
    this.press('E SPACE ENTER', () => this.act());
    this.tee(0);
  }

  private actors(): void {
    const put = (frame: string, texture = ATLAS): Image => this.add.image(0, 0, texture, frame).setOrigin(0.5, 1);
    this.pen = this.add.graphics().setDepth(900);
    this.shade = put('shade:0').setOrigin(0.5).setAlpha(0.45).setDepth(3);
    this.ball = put('ball:0').setOrigin(0.5);
    this.flag = put('cup:0').setOrigin(3.5 / 14, 27.5 / 30);
    this.bird = put('peacock:0');
    this.me = this.add.image(0, 0, 'aman-' + this.state.outfit, 9).setOrigin(0.5, 1);
    this.caddie = put('lakhan:9', CROWD);
  }

  protected score(): number {
    return this.total + this.strokes;
  }

  /** The same wind and the same bird for the whole day. */
  private chance(): number {
    return dayRoll(this.state.day, 820 + this.rolls++);
  }

  // --- One hole ---

  private tee(index: number): void {
    this.index = index;
    this.hole = COURSE[index];
    this.strokes = 0;
    this.wind = { angle: this.chance() * Math.PI * 2, force: 0.15 + this.chance() * 0.75 };
    for (const thing of this.holeThings) thing.destroy();
    this.holeThings = [
      this.add.image(0, 0, canvas(this, 'golf-hole-' + index, paintHole(this.hole))).setOrigin(0).setDepth(0),
      ...this.hole.trees.map(({ x, y }) => this.add.image(x, y + 6, ATLAS, 'tree:0').setOrigin(0.5, 1).setDepth(y + 6)),
    ];
    this.flag.setPosition(this.hole.cup.x, this.hole.cup.y).setDepth(this.hole.cup.y);
    this.bird.setVisible(!!this.hole.peacock);
    this.say(this.hole.tips[0]);
    this.address(this.hole.tee);
  }

  /** He stands next to the ball, and the ball lies there as if nothing had happened. */
  private address({ x, y }: Point): void {
    this.at = { x, y };
    this.aim = angleTo(this.at, this.hole.cup);
    this.power = this.timing = 0;
    this.place(this.at, 0);
    this.me.setPosition(x - 9, y + 5).setDepth(y + 5);
    this.caddie.setPosition(x - 27, y + 1).setDepth(y + 1);
    this.step = 'aim';
    this.show();
  }

  private place({ x, y }: Point, z: number): void {
    this.ball.setPosition(x, y - z).setDepth(z > 0 ? 800 : y).setScale(1 + z / 130);
    this.shade.setPosition(x + z * 0.12, y + 2).setAlpha(0.45 - z / 200);
  }

  private get putting(): boolean { return lieAt(this.hole, this.at) === 'green'; }

  private act(): void {
    if (this.step === 'aim') [this.step, this.power] = ['power', 0];
    else if (this.step === 'power') this.topOfSwing();
    else if (this.step === 'timing') this.strike((this.timing - MARK) / 0.35);
    else return;
    this.audio.cue('tick', { volume: 0.1 });
    this.show();
  }

  private topOfSwing(): void {
    this.timing = this.power;
    if (this.putting) this.strike(0);
    else this.step = 'timing';
  }

  private strike(late: number): void {
    const swing: Swing = { angle: this.aim, power: Math.max(0.04, this.power), timing: Math.max(-1, Math.min(1, late)) };
    this.strokes++;
    this.pecked = false;
    this.clock = 0;
    this.audio.cue(this.putting ? 'tick' : 'bat-hit', { volume: 0.14, rate: this.putting ? 0.8 : 1.35 });
    if (this.putting) [this.rolling, this.step] = [putt(this.at, swing), 'roll'];
    else [this.flight, this.step] = [fly(this.hole, this.at, swing, this.wind), 'flight'];
    if (Math.abs(swing.timing) < 0.12 && !this.putting) this.call('PURE', 'good');
    this.show();
  }

  // --- Time ---

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.clock += dt;
    this.live();
    if (this.step === 'aim') this.turn(dt);
    if (this.step === 'power') this.fill(dt);
    if (this.step === 'timing') this.fall(dt);
    if (this.step === 'flight') this.soar();
    if (this.step === 'roll') this.run(dt);
    this.draw();
  }

  private live(): void {
    this.flag.setFrame('cup:' + Math.floor(this.time.now / 260) % 2);
    if (!this.hole.peacock) return;
    const { x, y } = peacockAt(this.hole.peacock, this.time.now / 1000);
    const proud = Math.floor(this.time.now / 1000 / 9) % 3 === 2;
    this.bird.setPosition(x, y + 4).setDepth(y + 4).setFrame(`peacock:${proud ? 2 : Math.floor(this.time.now / 240) % 2}`);
  }

  private turn(dt: number): void {
    const { a, d, left, right } = this.keys;
    const way = Number(d.isDown || right.isDown) - Number(a.isDown || left.isDown);
    // Fine at first, and then faster, so that both a putt and a change of mind are possible.
    this.aim += way * TURN * dt * (this.putting ? 0.6 : 1);
  }

  private fill(dt: number): void {
    this.power += dt / FILL;
    if (this.power >= 1) {
      this.power = 1;
      this.topOfSwing();
      this.show();
    }
  }

  private fall(dt: number): void {
    this.timing -= dt / FALL;
    if (this.timing < -0.14) this.strike(-1);
  }

  private soar(): void {
    const { flight } = this;
    if (!flight) return;
    const t = Math.min(1, this.clock / flight.seconds);
    const at = along(flight, t);
    this.place(at, at.z);
    if (t < 1) return;
    if (flight.leaves) this.leaves();
    this.rolling = bounce(this.hole, flight);
    this.step = 'roll';
  }

  private leaves(): void {
    this.audio.cue('whoosh', { volume: 0.1, rate: 0.7 });
    this.say('Leaves. The tree has been a member since 1931.');
  }

  private run(dt: number): void {
    const ball = this.rolling!;
    if (this.hole.peacock && !this.pecked && pecks(this.bird, ball)) return this.peck(ball);
    const rest = roll(this.hole, ball, dt);
    this.place(ball, 0);
    if (rest === 'rolling') return;
    if (rest === 'cup') return this.holed();
    if (rest === 'still') return this.lies(ball);
    this.lost(rest);
  }

  private lies(ball: Point): void {
    const lie = lieAt(this.hole, ball);
    if (this.strokes >= MOST) return this.holed();
    this.say(lie === 'green' ? this.hole.tips[1] : SPOTS[lie] ?? '');
    this.address(ball);
  }

  private peck(ball: Rolling): void {
    this.pecked = true;
    this.audio.cue('pop', { volume: 0.14 });
    const { cup } = this.hole;
    const closer = this.chance() < 0.55;
    const angle = angleTo(ball, cup) + (this.chance() - 0.5);
    ball.x += Math.cos(angle) * (closer ? 30 : -24);
    ball.y += Math.sin(angle) * (closer ? 30 : -24);
    [ball.vx, ball.vy] = [0, 0];
    this.call(closer ? 'ADOPTED' : 'REMOVED', closer ? 'gold' : 'bad');
    this.say(closer ? 'He has put it where he would have hit it.' : 'He has ruled on it. There is no appeal.');
  }

  private lost(rest: 'water' | 'out'): void {
    this.strokes++;
    this.audio.cue(rest === 'water' ? 'splash' : 'groan', { volume: 0.14 });
    this.call(rest === 'water' ? 'SPLASH' : 'OUT', 'bad');
    this.say(rest === 'water' ? 'There are four hundred in there, sir. On Sundays my nephew dives.' : 'Over the hedge. Somebody’s soup, I think. One more stroke.');
    if (this.strokes >= MOST) this.holed();
    else this.address(this.at);
  }

  private holed(): void {
    this.step = 'between';
    this.strokes = Math.min(this.strokes, MOST);
    const under = this.strokes <= this.hole.par;
    this.ball.setPosition(this.hole.cup.x, this.hole.cup.y);
    this.audio.cue(under ? 'applause' : 'pop', { volume: 0.13 });
    this.call(nameOf(this.strokes), under ? 'gold' : 'info');
    this.say(under ? 'That one I will tell at home.' : 'It went in, sir. The card does not ask how it felt.');
    this.total += this.strokes;
    this.strokes = 0;
    this.time.delayedCall(WAIT * 1000, () => this.index + 1 < COURSE.length ? this.tee(this.index + 1) : this.cardIn());
  }

  private cardIn(): void {
    this.finish({ finished: true, won: this.total <= PAR + 2, score: this.total });
  }

  // --- Lines, bars and words ---

  private draw(): void {
    this.pen.clear();
    this.vane();
    if (this.step === 'aim' || this.step === 'power' || this.step === 'timing') {
      this.line();
      this.club();
      this.bar();
    }
  }

  /** As far as a full swing would go, with a ring where the flag is asking for it. */
  private line(): void {
    const reach = REACH[lieAt(this.hole, this.at)];
    for (let d = 14; d < reach; d += 9) this.dot(d, d / reach < this.power ? GOLD : SOFT, 0.75 - d / reach * 0.45, 1);
    this.dot(reach * needed(this.hole, this.at), GOOD, 0.95, 2);
  }

  private dot(d: number, color: number, alpha: number, size: number): void {
    this.pen.fillStyle(color, alpha).fillRect(Math.round(this.at.x + Math.cos(this.aim) * d) - size / 2, Math.round(this.at.y + Math.sin(this.aim) * d) - size / 2, size + 1, size + 1);
  }

  private club(): void {
    const back = this.step === 'timing' ? this.timing : this.power;
    const angle = Math.PI * (0.32 + back * 1.05);
    const { x, y } = this.me;
    this.pen.lineStyle(1, 0xcfd8e2).lineBetween(x + 4, y - 12, x + 4 + Math.cos(angle) * 14, y - 12 + Math.sin(angle) * 14);
  }

  private bar(): void {
    const { scrollX, scrollY, width, height } = this.cameras.main;
    const [x, y] = [Math.round(scrollX + (width - BAR.w) / 2), Math.round(scrollY + height - 44)];
    const at = (share: number): number => x + Math.round(BAR.w * share);
    this.pen.fillStyle(INK).fillRect(x - 2, y - 2, BAR.w + 4, BAR.h + 4).fillStyle(0x4a4148).fillRect(x, y, BAR.w, BAR.h);
    this.pen.fillStyle(this.power > 0.93 ? 0xe0583f : GOLD).fillRect(x, y, Math.round(BAR.w * this.power), BAR.h);
    this.pen.fillStyle(GOOD).fillRect(at(needed(this.hole, this.at)) - 1, y - 4, 2, BAR.h + 8);
    if (this.putting) return;
    this.pen.fillStyle(PAPER).fillRect(at(MARK) - 2, y - 2, 5, BAR.h + 4);
    if (this.step === 'timing') this.pen.fillStyle(0xc8447f).fillRect(at(Math.max(0, this.timing)) - 1, y - 5, 3, BAR.h + 10);
  }

  private vane(): void {
    const { scrollX, scrollY } = this.cameras.main;
    const [x, y] = [Math.round(scrollX) + 30, Math.round(scrollY) + 30];
    this.pen.fillStyle(INK, 0.75).fillCircle(x, y, 21).lineStyle(1, PAPER, 0.6).strokeCircle(x, y, 19);
    const { angle, force } = this.wind;
    const [dx, dy] = [Math.cos(angle) * (6 + force * 9), Math.sin(angle) * (6 + force * 9)];
    this.pen.lineStyle(1, PAPER).lineBetween(x - dx, y - dy, x + dx, y + dy);
    this.pen.fillStyle(GOLD).fillRect(Math.round(x + dx) - 2, Math.round(y + dy) - 2, 4, 4);
  }

  private say(words: string): void {
    this.hint = words;
    this.show();
  }

  private call(text: string, tone: Tone): void {
    this.shout = { text, tone };
    this.show();
  }

  private show(): void {
    const help: Partial<Record<Step, string>> = { aim: 'A and D to aim, E to swing', power: 'E at the green line', timing: 'E again at the white mark' };
    const metres = Math.round(distance(this.at, this.hole.cup) * 0.55);
    this.hud({
      title: `${this.index + 1}. ${this.hole.name}`, shout: this.shout.text, tone: this.shout.tone,
      stats: [['Par', String(this.hole.par)], ['Strokes', String(this.strokes)], ['Round', String(this.total + this.strokes)], ['To the flag', `${metres} m`], ['Wind', BREEZE[Math.min(BREEZE.length - 1, Math.floor(this.wind.force * BREEZE.length))]]],
      hint: [this.hint && `“${this.hint}”`, help[this.step]].filter(Boolean).join('  ·  '),
    });
  }
}
