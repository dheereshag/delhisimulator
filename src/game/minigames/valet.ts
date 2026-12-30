import type Phaser from 'phaser';
import { CAR_HEADINGS, carSheet } from '../art/garage/cars.ts';
import type { Tone } from '../bridge.ts';
import type { Rect } from '../map.ts';
import { HAIR_COLORS, SKINS } from '../life/look.ts';
import { modelOf, paintOf, type ModelId } from '../life/garage/catalogue.ts';
import { drawnSheet } from '../textures.ts';
import { Minigame } from './base.ts';
import { canvas } from './gym/picture.ts';
import { BAY, bayAt, footprint, headingFor, planShift, START, STROLL, WALLS, type Errand, type Shift } from './valet/lot.ts';
import { FLAT, paintLot, SHEET } from './valet/paint.ts';
import { drive, gapTo, parking, touches, type Car } from './valet/rules.ts';

type Image = Phaser.GameObjects.Image;
type Pressed = Record<'w' | 'a' | 's' | 'd' | 'up' | 'left' | 'down' | 'right', Phaser.Input.Keyboard.Key>;

const DOG = 'dog-senator';
const [GOLD, INK] = [0xf0c84a, 0x1d1719];
const PAUSE = 1.7;
/** Seconds in which the guest still thinks about a tip. */
const PATIENCE = 42;
/** One more than this many scratches, and Irfan parks the rest himself. */
export const FORGIVEN = 2;
/** What is left of the speed after meeting something, and how long a scratch keeps him from counting the next. */
const [BOUNCE, SORE] = [-0.35, 0.8];
const HEEL = 12;
const PURR = { pitch: 0.75, loud: 0.7 } as const;

const SCRATCHES = ['That was only the paint. The paint has a name.', 'It will polish out, or somebody will move abroad.', 'The other one was on the line. That is what we shall say.'] as const;
const PARKED = ['He did not even wake the cat.', 'Exactly like that. Now give me the key, slowly.'] as const;
const RADIO = 'It is on a station about sailing now. The guest will know.';

/** Forty metres in something that costs more than the street he lives in, twice. */
export class Valet extends Minigame {
  private shift!: Shift;
  private walls: Rect[] = [];
  private index = 0;
  private car: Car = START;
  private image!: Image;
  private dog!: Image;
  private dogWay: 1 | -1 = 1;
  private marks!: Phaser.GameObjects.Graphics;
  private keys!: Pressed;
  private clock = 0;
  private sore = 0;
  private pause = 0;
  private scratches = 0;
  /** Cars that came back after the guest had stopped smiling. */
  private late = 0;
  private prompt = 0;
  private tuned = false;
  private words = '';
  private shout: { text: string; tone: Tone } = { text: '', tone: 'info' };
  private view = '';

  constructor() {
    super('valet');
  }

  protected begin(): void {
    Object.assign(this, { index: 0, clock: 0, sore: 0, pause: 0, scratches: 0, late: 0, prompt: 0, tuned: false, dogWay: 1, shout: { text: '', tone: 'info' }, view: '' });
    this.shift = planShift(this.options.turn as number, Math.random);
    this.walls = [...WALLS, ...this.shift.parked.map(footprint)];
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(0x2f5f3e).setRoundPixels(true).setScroll(Math.round((SHEET.w - width) / 2), Math.round((SHEET.h - height) / 2));
    this.add.image(0, 0, canvas(this, 'valet-lot', paintLot())).setOrigin(0).setDepth(0);
    this.marks = this.add.graphics().setDepth(1);
    for (const { x, y, heading, model, paint } of this.shift.parked) this.stand({ x, y, heading }, model, paint);
    this.dog = this.add.image(STROLL.from, STROLL.y * FLAT, 'enclave-life', DOG + ':0').setOrigin(0.5, 1).setDepth(STROLL.y).setVisible(false);
    this.keys = this.input.keyboard!.addKeys({ w: 'W', a: 'A', s: 'S', d: 'D', up: 'UP', left: 'LEFT', down: 'DOWN', right: 'RIGHT' }, false) as Pressed;
    this.press('R', () => this.touchRadio());
    this.events.once('shutdown', () => this.audio.quiet());
    this.collect();
  }

  private get errand(): Errand { return this.shift.errands[this.index]; }

  /** Parked ones have nobody in them. The one that moves has him in it, sitting very straight. */
  private stand({ x, y, heading }: Pick<Car, 'x' | 'y' | 'heading'>, model: ModelId, paint: number, driven = false): Image {
    const { skin, hairColor } = this.state.life.body.look;
    const key = `valet-${model}-${paint}${driven ? '-his' : ''}`;
    const driver = driven ? { skin: SKINS[skin], hair: HAIR_COLORS[hairColor].color, shirt: '#8f2547' } : undefined;
    drawnSheet(this, key, () => carSheet(model, { paint: paintOf(model, paint).color, driver }, ['level']));
    return this.place(this.add.image(0, 0, key, 0), { x, y, heading });
  }

  private place(image: Image, { x, y, heading }: Pick<Car, 'x' | 'y' | 'heading'>): Image {
    const turn = Math.round(heading / (Math.PI * 2) * CAR_HEADINGS);
    return image.setFrame(((turn % CAR_HEADINGS) + CAR_HEADINGS) % CAR_HEADINGS).setPosition(Math.round(x), Math.round(y * FLAT)).setDepth(y);
  }

  /** Somebody has got out without looking back, and left the door open. */
  private collect(): void {
    const { model, paint, nose, dog } = this.errand;
    this.car = START;
    this.clock = 0;
    this.image = this.stand(this.car, model, paint, true);
    this.dog.setVisible(dog);
    this.audio.play('engineStart');
    this.words = nose === 'out' ? 'This one leaves early. Nose to the aisle, so back it in.' : 'Nose to the hedge, between the lines.';
    this.say('', 'info');
  }

  private say(text: string, tone: Tone): void {
    this.shout = { text, tone };
  }

  /** The one thing he was told not to touch. */
  private touchRadio(): void {
    if (this.tuned) return;
    this.tuned = true;
    this.words = RADIO;
    this.audio.cue('bell', { volume: 0.1, rate: 0.6 });
    this.say('THE RADIO', 'bad');
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.prompt += dt;
    if (this.dog.visible) this.walkDog(dt);
    if (this.pause > 0) this.wait(dt);
    else this.steer(dt);
    this.draw();
    this.tell();
  }

  private steer(dt: number): void {
    const { w, a, s, d, up, left, down, right } = this.keys;
    this.clock += dt;
    this.sore -= dt;
    const pedal = Number(w.isDown || up.isDown) - Number(s.isDown || down.isDown);
    const next = drive(this.car, { pedal, turn: Number(d.isDown || right.isDown) - Number(a.isDown || left.isDown) }, dt);
    if (this.walls.some(wall => touches(next, wall))) this.scratch();
    else if (this.meetsDog(next)) this.giveWay();
    else this.car = next;
    this.audio.runEngine(Math.abs(this.car.speed) / 150, pedal !== 0, PURR);
    this.place(this.image, this.car);
    this.check();
  }

  private scratch(): void {
    this.car = { ...this.car, speed: this.car.speed * BOUNCE };
    if (this.sore > 0) return;
    this.sore = SORE;
    this.words = SCRATCHES[this.scratches % SCRATCHES.length];
    this.scratches++;
    this.audio.cue('crash', { volume: 0.12, rate: 1.3 });
    this.cameras.main.shake(140, 0.006);
    this.say('SCRATCH', 'bad');
    if (this.scratches > FORGIVEN) this.pause = PAUSE;
  }

  // --- Senator, who was here first ---

  private walkDog(dt: number): void {
    const { dog } = this;
    const x = dog.x + this.dogWay * STROLL.pace * dt;
    const blocked = gapTo(this.car, { x: x + this.dogWay * HEEL, y: STROLL.y }) < HEEL;
    if (blocked || x < STROLL.from || x > STROLL.to) this.dogWay = this.dogWay > 0 ? -1 : 1;
    else dog.setX(x);
    dog.setFlipX(this.dogWay < 0).setFrame(`${DOG}:${Math.floor(this.time.now / 180) % 2}`);
  }

  private meetsDog(next: Car): boolean {
    const at = { x: this.dog.x, y: STROLL.y };
    const gap = gapTo(next, at);
    return this.dog.visible && gap < HEEL && gap < gapTo(this.car, at);
  }

  private giveWay(): void {
    if (Math.abs(this.car.speed) > 12) {
      this.audio.cue('bark', { volume: 0.12, rate: 0.8 });
      this.words = 'He has right of way. He has always had right of way.';
      this.say('SENATOR', 'info');
    }
    this.car = { ...this.car, speed: 0 };
  }

  // --- Between the lines ---

  private check(): void {
    const { index, nose } = this.errand;
    const how = parking(this.car, bayAt(index), headingFor(index, nose));
    if (how === 'yes') this.parked();
    if (how === 'turned' && this.shout.text !== 'WRONG WAY ROUND') {
      this.words = 'It is in. It is in the wrong way round. The guest will think he is leaving.';
      this.say('WRONG WAY ROUND', 'bad');
    }
  }

  private parked(): void {
    this.pause = PAUSE;
    this.audio.quiet();
    this.audio.cue('coin', { volume: 0.12 });
    this.audio.play('doorClose');
    this.words = PARKED[this.index % PARKED.length];
    this.say(this.clock < PATIENCE ? 'PARKED' : 'PARKED, IN THE END', 'gold');
    this.late += Number(this.clock >= PATIENCE);
  }

  private wait(dt: number): void {
    this.pause -= dt;
    if (this.pause > 0) return;
    const over = this.scratches > FORGIVEN;
    if (over || this.index + 1 === this.shift.errands.length) return this.handIn(!over);
    this.leaveCar();
    this.index++;
    this.collect();
  }

  /** He gets out, and it becomes one more thing not to touch. */
  private leaveCar(): void {
    this.image.destroy();
    this.stand(this.car, this.errand.model, this.errand.paint);
    this.walls.push(footprint(this.car));
  }

  private handIn(won: boolean): void {
    this.finish({ finished: true, won, score: this.score(), extra: { tip: this.tips() } });
  }

  protected score(): number {
    return this.index;
  }

  /** One for every car that came back as it left, and in time. */
  private tips(): number {
    return Math.max(0, this.shift.errands.length - this.scratches - this.late - Number(this.tuned));
  }

  private draw(): void {
    const [x, y, w, h] = bayAt(this.errand.index);
    const [middle, up] = [x + BAY.w / 2, headingFor(this.errand.index, this.errand.nose) < 0 ? -1 : 1];
    const pulse = 0.35 + 0.2 * Math.sin(this.prompt * 4);
    const centre = (y + h / 2) * FLAT;
    this.marks.clear().fillStyle(GOLD, pulse).fillRect(x + 1, y * FLAT, w - 1, h * FLAT);
    this.marks.fillStyle(INK, 0.6).fillTriangle(middle - 7, centre - up * 4, middle + 7, centre - up * 4, middle, centre + up * 7);
  }

  private tell(): void {
    const { model, nose } = this.errand;
    const left = Math.max(0, Math.ceil((1 - this.clock / PATIENCE) * 20) / 20);
    const view = {
      title: `${modelOf(model).name}, nose ${nose}`, shout: this.shout.text, tone: this.shout.tone,
      stats: [['Car', `${this.index + 1} of ${this.shift.errands.length}`], ['Scratches', `${this.scratches} of ${FORGIVEN}`]] as const,
      meters: [{ label: 'Patience', value: left, tone: left < 0.3 ? 'bad' as const : 'info' as const }],
      hint: `“${this.words}”  ·  W forward, S back, A and D turn the wheel`,
    };
    const key = JSON.stringify(view);
    if (key === this.view) return;
    this.view = key;
    this.hud(view);
  }
}
