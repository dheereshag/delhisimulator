import Phaser from 'phaser';
import { registerAtlas } from '../art/landmarks/atlas.ts';
import { CROWD_SIZE } from '../art/passport/folk.ts';
import { passportSprites, PASSPORT_ATLAS } from '../art/passport.ts';
import { note } from '../art/gym/writing.ts';
import { POSE } from '../art/landmarks/folk.ts';
import type { Tone } from '../bridge.ts';
import { raining } from '../weather.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { keycap } from './counter/desk.ts';
import { canvas } from './gym/picture.ts';
import { GAP, Line, NOTICE, PLACES, REACH, type Comer, type LineEvent } from './queue/line.ts';
import { drop, GATE, HALF, paintBus, paintStreet, shade, STREET } from './queue/street.ts';

type Sprite = Phaser.GameObjects.Sprite;

const SLOT = 38;
const RIGHT = 9;
const UP = 3;
/** Whoever stands where he wants to be soon walks there at this pace. */
const PACE = 95;

const WANTS: Record<Comer, readonly string[]> = {
  uncle: ['Only one question!', 'I was here in the morning.', 'My brother is already inside. In spirit.', 'I am not in the line. I am beside it.'],
  file: ['For Madam. Urgent. Very.', 'This file cannot stand.'],
  grandma: ['Son, is this the line for sitting down?', 'My knees were here at nine. I came after.'],
  student: ['Fourth time today I need the copier. Hold my place?'],
};
const SAID: Partial<Record<LineEvent, readonly string[]>> = {
  blocked: ['Uncle, the line starts at the tree.', 'Everybody here has one question, sir.', 'It is a nice file. The end is back there.'],
  squeezed: ['And now I am one further back.', 'He is in. I was watching the birds.'],
  let: ['After you. Please.', 'Take mine. I have young knees.'], helped: ['Go. You are between me and the man with the newspaper.'],
  refused: ['The line starts... no. I heard it as I said it.'], splash: ['The file. Not the file.'],
  rude: ['She waited. Then somebody else was nicer than me.'], shielded: ['Dry. The file. Not me.'],
};
/** Thirty rupees, and worth every one of them. */
const WATERPROOF = { words: 'It runs off the plastic. Thirty rupees, and I feel like a king.', shout: 'Dry inside' } as const;
const TONES: Partial<Record<LineEvent, Tone>> = { blocked: 'good', let: 'gold', helped: 'gold', squeezed: 'bad', splash: 'bad', refused: 'bad', shielded: 'good' };
const SOUND: Partial<Record<LineEvent, Parameters<Minigame['audio']['cue']>[0]>> = { squeezed: 'groan', let: 'coin', helped: 'coin', splash: 'splash', shielded: 'splash', blocked: 'pop', refused: 'error', rude: 'error' };

/** Twelve people, one gate, and half a minute of democracy. */
export class Queue extends Minigame {
  private line!: Line;
  private me!: Sprite;
  private front: Sprite[] = [];
  private back: Sprite[] = [];
  private visitor: Sprite | null = null;
  private shades: Phaser.GameObjects.Image[] = [];
  private bus!: Phaser.GameObjects.Image;
  private water!: Phaser.GameObjects.Particles.ParticleEmitter;
  private key!: Phaser.GameObjects.Image;
  private shield!: Phaser.Input.Keyboard.Key;
  private clock = 0;
  private noteFor = 0;
  private lines = 0;
  private shout: { text: string; tone: Tone } = { text: '', tone: 'info' };
  private helped = { sneha: 0, kamla: 0 };
  private rain = false;
  private view = '';

  constructor() {
    super('queue');
  }

  protected begin(): void {
    const { day, minuteOfDay } = this.state;
    Object.assign(this, { front: [], back: [], shades: [], visitor: null, clock: 0, noteFor: 0, lines: Math.floor(day), shout: { text: '', tone: 'info' }, helped: { sneha: 0, kamla: 0 }, view: '' });
    this.rain = raining(day, minuteOfDay);
    this.line = new Line({ roll: Math.random, rain: this.rain, friend: this.options.sneha ? null : 'student', ahead: PLACES - Number(this.options.skip ?? 0) });
    registerAtlas(this, PASSPORT_ATLAS, passportSprites());
    this.paint();
    this.shield = this.input.keyboard!.addKey('SPACE', false);
    this.press('D RIGHT', () => this.react(this.line.forward()));
    this.press('E', () => this.react(this.line.block()));
    this.press('S DOWN', () => this.react(this.line.let()));
    this.listen();
    this.aim(1);
    this.say('The line is a democracy. I am its army.', GATE.x * HALF - 60, 3);
  }

  private listen(): void {
    this.audio.bed('crowd', 0.05);
    this.audio.bed('traffic', 0.05);
    if (this.rain) this.audio.bed('rain', 0.12);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.audio.quiet());
  }

  // --- The picture ---

  private slot(n: number): number {
    return (GATE.x + 8) * HALF - n * SLOT;
  }

  private person(look: string, x: number): Sprite {
    return this.add.sprite(x, STREET.feet * HALF, PASSPORT_ATLAS, `${look}:${RIGHT}`).setOrigin(0.5, 1).setScale(HALF).setDepth(10).setName(look);
  }

  private paint(): void {
    this.cameras.main.setBackgroundColor(0x4f4a54).setRoundPixels(true);
    this.add.image(0, 0, canvas(this, 'queue-street' + Number(this.rain), paintStreet(this.rain))).setOrigin(0).setScale(HALF);
    this.person('rana', (GATE.x - 12) * HALF).setFrame('rana:0').setDepth(9);
    const { ahead } = this.line;
    this.front = Array.from({ length: ahead }, (_, i) => this.person(`crowd${(i * 3 + this.state.day) % CROWD_SIZE}`, this.slot(ahead - 1 - i)));
    this.back = [0, 1, 2, 3].map(i => this.person(`crowd${((ahead + i) * 3 + this.state.day) % CROWD_SIZE}`, this.slot(ahead + 1 + i)));
    this.me = this.add.sprite(this.slot(ahead), STREET.feet * HALF, 'aman-' + this.state.outfit, RIGHT).setOrigin(0.5, 1).setScale(HALF).setDepth(11);
    this.bus = this.add.image(-400, STREET.h * HALF + 6, canvas(this, 'queue-bus', paintBus())).setOrigin(0, 1).setScale(HALF).setDepth(30);
    this.water = this.add.particles(0, 0, canvas(this, 'queue-drop', drop()), { speedX: { min: -90, max: 90 }, speedY: { min: -260, max: -120 }, gravityY: 520, lifespan: 900, scale: HALF, emitting: false }).setDepth(31);
    this.key = this.add.image(0, 0, canvas(this, 'queue-key', keycap('D', true))).setOrigin(0.5, 1).setScale(HALF).setDepth(40).setVisible(false);
  }

  private aim(share: number): void {
    const camera = this.cameras.main;
    const to = this.me.x - this.scale.width * 0.42;
    camera.setScroll(camera.scrollX + (to - camera.scrollX) * share, STREET.h * HALF - this.scale.height);
  }

  // --- Time ---

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.clock += dt;
    if (!this.line.over) this.react(this.line.step(dt, this.shield.isDown));
    this.walk(dt);
    this.ground();
    this.drive(dt);
    this.aim(1 - Math.exp(-5 * dt));
    if (this.noteFor > 0 && (this.noteFor -= dt) <= 0) this.children.getByName('note')?.destroy();
    this.prompt();
    this.tell();
  }

  private stride(sprite: Sprite, to: number, dt: number, rest: string | number): void {
    const left = to - sprite.x;
    const step = Math.sign(left) * Math.min(Math.abs(left), PACE * dt);
    sprite.x += step;
    const frame = Math.abs(left) > 1 ? RIGHT + 1 + Math.floor(this.clock * 8) % 2 : null;
    if (typeof rest === 'number') sprite.setFrame(frame ?? rest);
    else sprite.setFrame(`${sprite.name}:${frame ?? rest}`);
  }

  private walk(dt: number): void {
    const { line } = this;
    const count = this.front.length;
    this.front.forEach((one, i) => this.stride(one, this.slot(count - 1 - i + Number(!line.gap)), dt, String(RIGHT)));
    this.stride(this.me, this.slot(line.ahead), dt, this.line.shield ? 0 : RIGHT);
    this.me.setY(STREET.feet * HALF + (this.line.shield ? 3 : 0));
    this.back.forEach((one, i) => this.stride(one, this.slot(line.ahead + 1 + i), dt, String(RIGHT)));
    if (!this.visitor || !line.visitor) return;
    const { far, gone, kind } = line.visitor;
    this.visitor.setPosition(this.slot(line.ahead) + 17, STREET.feet * HALF + 10 + far * 62).setDepth(12);
    const frame = gone ? Math.floor(this.clock * 7) % 2 + 1 : far <= 0.02 ? kind === 'grandma' ? POSE.bend : UP : UP + 1 + Math.floor(this.clock * 7) % 2;
    this.visitor.setFrame(`${this.visitor.name}:${frame}`);
  }

  /** One shadow for everybody who is here right now. */
  private ground(): void {
    const people = [...this.front, ...this.back, this.me, ...(this.visitor ? [this.visitor] : [])];
    while (this.shades.length < people.length) this.shades.push(this.add.image(0, 0, canvas(this, 'queue-shade', shade())).setScale(HALF).setDepth(8));
    this.shades.forEach((one, i) => people[i] ? one.setPosition(people[i].x, people[i].y - 2).setVisible(true) : one.setVisible(false));
  }

  /** It is always the 419, and it always finds the puddle. */
  private drive(dt: number): void {
    const { water } = this.line;
    if (water !== null) this.bus.setX(this.me.x - 160 - water / NOTICE * 330);
    else if (this.bus.x > -400) this.bus.x = this.bus.x > this.me.x + 500 ? -400 : this.bus.x + 370 * dt;
  }

  private prompt(): void {
    const { line } = this;
    const { visitor } = line;
    const near = visitor && !visitor.gone && visitor.far <= REACH;
    const wanted = line.over ? null : line.water !== null ? 'SPACE' : near ? 'E  S' : line.gap ? 'D' : null;
    this.key.setVisible(!!wanted);
    if (!wanted) return;
    canvas(this, 'queue-key', keycap(wanted, line.open > GAP * 0.55 || Math.floor(this.clock * 6) % 2 > 0));
    this.key.setTexture('queue-key').setPosition(Math.round(this.me.x), STREET.feet * HALF - 50);
  }

  // --- What happened ---

  private react(events: readonly LineEvent[]): void {
    for (const event of events) {
      if (event === 'moved') this.leaveFront();
      else if (event === 'stepped') this.audio.playFootstep('street');
      else if (event === 'comes') this.come();
      else if (event === 'end') this.arrive();
      else this.happen(event);
    }
  }

  private leaveFront(): void {
    const first = this.front.shift();
    if (first) this.tweens.add({ targets: first, alpha: 0, x: first.x + 20, duration: 500, onComplete: () => first.destroy() });
  }

  private come(): void {
    const { kind } = this.line.visitor!;
    const kamla = kind === 'grandma' && !this.options.kamla && !this.helped.kamla;
    const look = kind === 'student' ? 'sneha' : kind === 'file' ? 'corridor' : kind === 'grandma' ? kamla ? 'kamla' : 'crowd0' : ['crowd4', 'crowd1', 'crowd2'][this.lines % 3];
    this.visitor?.destroy();
    this.visitor = this.person(look, this.me.x + 17);
    const words = WANTS[kind];
    this.say(words[this.lines++ % words.length], this.me.x + 34, 2.6);
  }

  private happen(event: LineEvent): void {
    const saved = event === 'splash' && this.options.folder;
    const words = saved ? [WATERPROOF.words] : SAID[event]!;
    this.say(words[this.lines++ % words.length], this.me.x - 40, 2);
    const cue = SOUND[event];
    if (cue) this.audio.cue(cue, { volume: 0.08 });
    this.shout = { text: { blocked: 'Held', let: 'Good manners', helped: 'Good manners', squeezed: 'One place lost', splash: 'Wet paper', shielded: 'Dry', refused: 'Oh no', rude: '' }[event as string] ?? '', tone: TONES[event] ?? 'info' };
    if (saved) this.shout = { text: WATERPROOF.shout, tone: 'good' };
    if (event === 'splash' || event === 'shielded') this.splash();
    if (event === 'let' && this.visitor?.name === 'kamla') this.helped.kamla = 1;
    if (event === 'helped') this.helped.sneha = 1;
    if (event === 'squeezed' || event === 'let' || event === 'helped') this.join(event === 'squeezed' && !this.visitor);
  }

  /** Somebody new stands directly in front of him. */
  private join(fromTheGap: boolean): void {
    const joined = this.visitor ?? this.person(fromTheGap ? 'crowd4' : 'crowd1', this.me.x + SLOT);
    this.visitor = null;
    this.front.push(joined.setY(STREET.feet * HALF).setDepth(10));
  }

  private splash(): void {
    this.water.emitParticleAt(this.me.x - 20, STREET.kerb * HALF, 26);
    this.cameras.main.shake(140, 0.003);
  }

  private say(words: string, x: number, seconds: number): void {
    this.children.getByName('note')?.destroy();
    const pix = note(words);
    const { scrollX, scrollY } = this.cameras.main;
    const left = Math.max(scrollX + 6, Math.min(scrollX + this.scale.width - pix.w - 6, x));
    this.add.image(Math.round(left), Math.max(scrollY + 34, STREET.feet * HALF - 72 - pix.h), canvas(this, 'queue-note', pix)).setOrigin(0).setDepth(50).setName('note');
    this.noteFor = seconds;
  }

  private arrive(): void {
    const { line } = this;
    this.audio.cue('bell', { volume: 0.08 });
    this.shout = { text: 'At the gate', tone: 'gold' };
    this.say(line.lost > 2 ? 'You again. You were in front of me an hour ago.' : line.manners > 1 ? 'I saw what you did for her. Go in, son.' : 'Number? Good. Go in. Do not run.', this.me.x + 20, 3);
    this.time.delayedCall(2400, () => this.finish({ finished: true, won: line.lost === 0, score: line.manners }));
  }

  private tell(): void {
    const { line } = this;
    const view = { title: 'Holding a place', stats: [['In front', String(Math.max(0, line.ahead))], ['Lost', String(line.lost)], ['Wet', String(this.options.folder ? 0 : line.damp)]] as [string, string][],
      hint: 'D: move up · E: “the line starts at the tree” · S: let them in front · Space: cover the file', shout: this.shout.text, tone: this.shout.tone };
    const key = JSON.stringify(view);
    if (key === this.view) return;
    this.view = key;
    this.hud(view);
  }

  protected finish(result: MinigameResult): void {
    const { lost, damp, manners } = this.line;
    super.finish({ ...result, extra: { lost, damp, manners, ...this.helped } });
  }
}
