import type Phaser from 'phaser';
import type { Arrow } from '../../art/festivals.ts';
import { BEAT, dancedAt, land, NEAR, phrase, roundLasts, ROUNDS, shownAt, type Landing } from '../../life/dance.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import { personFrame } from '../../walkers.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { Act, Party, Standing } from './party.ts';
import { FESTIVAL_ATLAS } from './show.ts';

const KEYS: Record<string, Arrow> = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down' };
const [WAITING, WANTED, HIT, MISSED] = [0, 1, 2, 3];
const HOP = 0.2;
const FRAME: Record<Arrow, number> = { left: 6, right: 9, up: POSE.cheer, down: POSE.bend };

/** The drum asks, he answers, and the whole circle does whatever he did, mistakes included. */
export class Dance implements Act {
  private readonly caps: Phaser.GameObjects.Image[];
  private round = 0;
  private t = 0;
  private steps = phrase(1, 0);
  private answers: Landing[] = [];
  private heard = 0;
  private hop = 0;
  private wrong = 0;
  private wrongTogether = false;

  constructor(private readonly party: Party, private readonly circle: readonly Standing[], private readonly drummer: Standing | undefined, private readonly done: (clean: boolean) => void) {
    const { scene } = party.world;
    this.caps = Array.from({ length: 6 }, () => scene.add.image(0, 0, FESTIVAL_ATLAS, 'arrow-left:0').setDepth(DEPTH_AIR + 6).setVisible(false));
    party.world.occupy(true);
    scene.input.keyboard!.on('keydown', this.press, this);
    this.begin();
  }

  private begin(): void {
    this.t = 0;
    this.heard = 0;
    this.steps = phrase(this.party.occasion.day, this.round);
    this.answers = this.steps.map(() => null);
  }

  private press(event: KeyboardEvent): void {
    const step = KEYS[event.code];
    if (!step || event.repeat) return;
    this.leap(step);
    const landing = land(this.steps, this.answers, step, this.t);
    if (!landing) return;
    this.answers[landing.i] = landing.how;
    const good = landing.how === 'good';
    if (!good) this.slip();
    this.party.world.audio.cue(good ? 'dhol' : 'pop', { volume: good ? 0.14 : 0.06, rate: good ? 1 + landing.i * 0.03 : 0.7 });
  }

  /** Nobody laughs at him. They have already copied it, and say so from where it does not hide the arrows. */
  private slip(): void {
    this.wrong++;
    if (this.wrongTogether) return;
    this.wrongTogether = true;
    const { x, y } = this.circle[0];
    this.party.world.shout('New step? Good step.', { x, y: y - 28 }, 'Somebody in the circle', 2400);
  }

  private leap(step: Arrow): void {
    this.hop = HOP;
    this.party.world.player.setFrame(personFrame(step, HOP));
    for (const guest of this.circle) guest.pose = { frame: FRAME[step], lift: 3 };
  }

  update(dt: number): void {
    this.t += dt;
    this.drum();
    this.missed();
    if ((this.hop -= dt) <= 0) for (const guest of this.circle) guest.pose = { frame: 0, lift: Math.abs(Math.sin(this.t / BEAT * Math.PI)) * 2 };
    this.party.world.player.setOrigin(0.5, 1 + Math.max(0, this.hop) * 0.8);
    this.draw();
    if (this.t < roundLasts(this.steps.length)) return;
    if (++this.round < ROUNDS) return this.begin();
    this.party.end();
    this.done(this.wrong < 3);
  }

  /** One hit for every step that he shows, and he comes off the ground with it. */
  private drum(): void {
    if (this.heard >= this.steps.length || this.t < shownAt(this.heard)) return;
    this.heard++;
    if (this.drummer) this.drummer.jump = HOP;
    this.party.world.audio.cue('dhol', { volume: 0.18, rate: 0.9 });
  }

  private missed(): void {
    for (const [i, answer] of this.answers.entries()) if (!answer && this.t > dancedAt(this.steps.length, i) + NEAR) this.answers[i] = 'off';
  }

  private draw(): void {
    const { x, y } = this.party.world.player;
    const { length } = this.steps;
    for (const [i, cap] of this.caps.entries()) {
      cap.setVisible(i < this.heard && i < length);
      if (!cap.visible) continue;
      const answer = this.answers[i];
      const due = Math.abs(dancedAt(length, i) - this.t);
      const frame = answer === 'good' ? HIT : answer ? MISSED : due < BEAT / 2 ? WANTED : WAITING;
      cap.setFrame(`arrow-${this.steps[i]}:${frame}`).setPosition(Math.round(x + (i - (length - 1) / 2) * 18), Math.round(y - 46 - (frame === WANTED ? 3 : 0)));
    }
    this.party.track('festival-dance', { title: this.t < dancedAt(length, 0) - BEAT ? 'Watch the drummer' : 'Your turn, on the beat', icon: 'fest-drum', order: 1, detail: 'WASD or the arrow keys', progress: Math.round((this.round + this.t / roundLasts(length)) / ROUNDS * 40) / 40 });
  }

  stop(): void {
    const { world } = this.party;
    world.scene.input.keyboard!.off('keydown', this.press, this);
    world.player.setOrigin(0.5, 1);
    for (const cap of this.caps) cap.destroy();
    for (const guest of this.circle) guest.pose = null;
    this.party.track('festival-dance', null);
    world.occupy(false);
  }
}
