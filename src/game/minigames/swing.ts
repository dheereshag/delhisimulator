import Phaser from 'phaser';
import { inVest } from '../art/gym/regulars.ts';
import { clothesOf } from '../art/hero.ts';
import type { Lifter } from '../art/gym/body.ts';
import { mark, paintJumper, paintLanded, paintPark, paintRider, PARK, RIDER } from '../art/treats/swing.ts';
import type { Tone } from '../bridge.ts';
import { figureOf } from '../life/body.ts';
import { Minigame } from './base.ts';
import { clamp } from './gym/drill.ts';
import { Moving, Place } from './pit/yard.ts';
import { CHAIN, JUMPS, METRE, Swing, TURN, type Moment } from './swing/swing.ts';

const DRAWN = 1 / 30;
/** The hip of somebody standing, and of somebody sitting on the seat, over what is under them. */
const HIP = 8;
const KIDS = { x: -200, y: -112 } as const;
const CALLS: Partial<Record<Moment, readonly string[]>> = {
  high: ['It is squeaking!', 'He is higher than the elephant!', 'My mother is looking.'],
  hurry: ['That is one turn! Jump!', 'There is a queue, you know!'],
  stood: ['He stood! He really stood!', 'Ten out of ten. No, nine. The hair.', 'My uncle cannot do that.'],
  sat: ['He sat down!', 'That counts from where he sat.', 'Is he alive? He is laughing.'],
};

const inkOf = (value: string): number => Phaser.Display.Color.HexStringToColor(value).color;
const LINK = [inkOf('#d5dde2'), inkOf('#7d878e')];

/** Three jumps off a swing that says it is for people up to the age of twelve. */
export class SwingGame extends Minigame {
  private swing!: Swing;
  private who!: Lifter;
  private place!: Place;
  private rider!: Moving;
  private chains!: Phaser.GameObjects.Graphics;
  private keys!: Record<'left' | 'right' | 'a' | 'd', Phaser.Input.Keyboard.Key>;
  private phase: 'ready' | 'going' | 'after' = 'ready';
  private jump = false;
  private land = false;
  private mouse = false;
  private clock = 0;
  private frameIn = 0;
  private wait = 0;
  private told = '';
  private spoken = 0;
  private shout: { text: string; tone: Tone; until: number } = { text: '', tone: 'gold', until: 0 };

  constructor() {
    super('swing');
  }

  protected begin(): void {
    Object.assign(this, { phase: 'ready', jump: false, land: false, mouse: false, clock: 0, frameIn: 0, wait: 0, told: '', spoken: 0, shout: { text: '', tone: 'gold', until: 0 } });
    this.swing = new Swing();
    const figure = figureOf(this.state);
    const himself = inVest(figure);
    const { shirt, pants } = clothesOf(figure);
    this.who = { ...himself, kit: { ...himself.kit, top: shirt, low: pants, sleeve: figure.outfit === 'casual' ? 0.36 : 1, leg: 1, shoe: '#2a2326' } };
    this.place = new Place(this, this.state, paintPark(METRE), PARK.ground);
    this.chains = this.add.graphics().setDepth(9);
    this.rider = new Moving(this, 'swing-rider', RIDER);
    this.rider.image.setDepth(10);
    this.keys = this.input.keyboard!.addKeys({ left: 'LEFT', right: 'RIGHT', a: 'A', d: 'D' }) as typeof this.keys;
    this.press('SPACE UP W ENTER E', () => this.act());
    this.press('DOWN S', () => this.act(true));
    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.click(pointer));
    this.audio.bed('birds', 0.1);
    this.events.once('shutdown', () => this.audio.quiet());
    this.place.say('Legs out when you go forward, legs under when you go back. Everybody knows that.', KIDS.x, KIDS.y, 30);
  }

  protected score(): number {
    return this.swing?.best ?? 0;
  }

  /** One button does whatever comes next: let go, and then feet down. */
  private act(feet = false): void {
    if (this.phase === 'after') return this.leave();
    if (this.phase === 'ready') {
      this.phase = 'going';
      return this.place.hush();
    }
    if (this.swing.phase === 'air') this.land = true;
    else if (!feet) this.jump = true;
  }

  /** With a mouse, a button that is held is legs out, one that is not is legs under, and the other one lets go. */
  private click(pointer: Phaser.Input.Pointer): void {
    if (this.phase === 'going' && this.swing.phase === 'swing' && !pointer.rightButtonDown()) this.mouse = true;
    else this.act();
  }

  private get push(): -1 | 0 | 1 {
    const { left, right, a, d } = this.keys;
    const [back, forward] = [left.isDown || a.isDown, right.isDown || d.isDown];
    if (back || forward) this.mouse = false;
    if (this.mouse) return this.input.activePointer.isDown ? 1 : -1;
    return forward ? 1 : back ? -1 : 0;
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.clock += dt;
    if (this.phase === 'going') this.play(dt);
    if (this.phase === 'after' && (this.wait -= dt) <= 0) this.leave();
    if ((this.frameIn -= dt) <= 0) {
      this.frameIn = DRAWN;
      this.draw();
    }
    this.tell();
  }

  private play(dt: number): void {
    this.swing.step(dt, { push: this.push, jump: this.jump, land: this.land });
    [this.jump, this.land] = [false, false];
    for (const moment of this.swing.moments.splice(0)) this.react(moment);
  }

  private react(moment: Moment): void {
    const { swing, audio, place } = this;
    if (moment === 'turn' || moment === 'high') audio.cue('clank', { volume: 0.02 + 0.05 * swing.reach, rate: 1.6 + 0.3 * Math.sign(swing.angle) });
    if (moment === 'jump') audio.cue('whoosh', { volume: 0.14 });
    if (moment === 'stood' || moment === 'sat') this.landed(moment === 'stood');
    if (moment === 'best') audio.cue('cheer', { volume: 0.12 });
    if (moment === 'end') return this.stop();
    const calls = CALLS[moment];
    if (!calls || (moment === 'high' && this.clock - this.spoken < 5)) return;
    this.spoken = this.clock;
    place.say(calls[(swing.jumps.length + Math.floor(this.clock)) % calls.length], KIDS.x, KIDS.y, 2.4);
  }

  private landed(stood: boolean): void {
    const { swing, audio, place, cameras } = this;
    const reached = swing.jumps[swing.jumps.length - 1];
    audio.cue(stood ? 'applause' : 'grunt', { volume: 0.1 });
    audio.play('thud');
    place.dust.explode(stood ? 18 : 40, PARK.swing + swing.x, -2);
    cameras.main.shake(140, stood ? 0.003 : 0.008);
    if (reached && reached === swing.best) place.stick('swing-mark', mark(reached), PARK.swing + reached / 100 * METRE, 4);
    this.shout = { text: `${(reached / 100).toFixed(2)} m`, tone: stood ? 'gold' : 'info', until: this.clock + 1.7 };
  }

  private stop(): void {
    [this.phase, this.wait] = ['after', 4.5];
    this.shout = { text: `Best ${(this.swing.best / 100).toFixed(2)} m`, tone: 'gold', until: this.clock + 5 };
  }

  private leave(): void {
    const { best, jumps } = this.swing;
    this.finish({ finished: jumps.length > 0, won: best > 0, score: best });
  }

  // --- Drawing ---

  private draw(): void {
    const { swing } = this;
    const hangs = swing.phase === 'swing' ? swing.angle : 0.5 * Math.exp(-this.swing.time * 0.6) * Math.sin(this.clock * 2.1);
    this.hang(hangs);
    if (swing.phase === 'swing') return this.ride(hangs);
    const x = Math.round(PARK.swing + swing.x);
    if (swing.phase === 'down') {
      this.rider.image.setPosition(x, 4);
      return this.rider.draw(clay => paintLanded(clay, this.who, { stood: swing.stood, at: clamp(swing.time / 0.6) }));
    }
    const near = clamp(1 - swing.y / 70) * Number(swing.vy < 0);
    this.rider.image.setPosition(x, Math.round(-swing.y - HIP - 40 * near));
    this.rider.draw(clay => paintJumper(clay, this.who, { tuck: 1 - near, rise: clamp(swing.vy / 160, -1, 1), mouth: 'open' }));
  }

  private ride(angle: number): void {
    const { swing } = this;
    this.rider.image.setPosition(Math.round(PARK.swing + Math.sin(angle) * CHAIN), Math.round(-PARK.bar + Math.cos(angle) * CHAIN));
    const mouth = swing.reach > 1.05 ? 'open' : swing.reach > 0.5 ? 'smile' : 'shut';
    this.rider.draw(clay => paintRider(clay, this.who, { angle, legs: swing.legs, mouth, blink: this.clock % 3.1 < 0.12 }));
  }

  /** Two chains, link by link. The far one is drawn a little darker and to the side. */
  private hang(angle: number): void {
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    this.chains.clear();
    for (const [i, off] of [[1, -2], [0, 2]] as const) {
      for (let k = 0; k < CHAIN; k += 2) this.chains.fillStyle(LINK[(k >> 1) % 2 ? 1 : i]).fillRect(Math.round(PARK.swing + off + s * k), Math.round(-PARK.bar + c * k), 2, 2);
    }
    if (this.swing.phase !== 'swing') this.chains.fillStyle(0x2f6fb0).fillRect(Math.round(PARK.swing + s * CHAIN) - 11, Math.round(-PARK.bar + c * CHAIN), 22, 5);
  }

  private hint(): string {
    const { swing, phase } = this;
    if (phase === 'ready') return 'Hold → going forward, ← going back · Space lets go, Space again puts your feet down · ↑ to begin';
    if (phase === 'after') return 'Space to go';
    if (swing.phase === 'air') return 'Space: feet down';
    if (swing.phase === 'down') return swing.stood ? 'On your feet' : 'Feet down just before the sand';
    if (swing.time > TURN) return 'Your turn is over. Space lets go';
    if (swing.reach > 0.95) return 'Space on the way up';
    return swing.speed > 0 ? '→ legs out' : '← legs under';
  }

  private tell(): void {
    const { swing, shout, clock } = this;
    const words = clock < shout.until ? shout.text : '';
    const hint = this.hint();
    const now = [hint, words, swing.jumps.length].join('|');
    if (now === this.told) return;
    this.told = now;
    this.hud({
      title: 'The swing', stats: [['Jump', `${Math.min(JUMPS, swing.jumps.length + Number(swing.phase !== 'down'))} of ${JUMPS}`], ['Best', `${(swing.best / 100).toFixed(2)} m`]],
      hint, shout: words, tone: shout.tone,
    });
  }
}
