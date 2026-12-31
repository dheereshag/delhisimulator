import type Phaser from 'phaser';
import type { Pix } from '../../../art/pix.ts';
import { STOVE, Wok as Rules } from '../rules/tropics.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';
import { local, painted, steering, type Image, type Steering } from './kit.ts';

const LIM = ['Higher! They are not asleep!', 'Feet first. Wrist comes.', 'The fire must lick it.', 'My mother is watching. She is dead, but she is watching.', 'Now you are cooking. Before, you were moving.'];

/** From the middle of the pan to the man at its handle. */
const ARM = 54;

/** An old pan, a new arm, and a fire that wants to join in. */
export class Wok implements Act {
  private readonly game = new Rules(Math.random);
  private readonly pan: Image;
  private readonly me: Image;
  private readonly clumps: Image[];
  private readonly aim: Image;
  private readonly fire: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly keys: Steering;
  private readonly left: number;
  private readonly top: number;
  private jerk = 0;

  constructor(private readonly stage: ActStage) {
    const { w, h, scene } = stage;
    this.left = Math.round((w - STOVE.w) / 2);
    this.top = h - STOVE.floor - 60;
    painted(stage, 'kitchen', w, h, p => kitchen(p, w, h, this.left, this.top), 0).setOrigin(0).setPosition(0, 0);
    this.pan = painted(stage, 'pan', 84, 22, (p) => {
      for (let y = 0; y < 14; y++) p.rect(8 + y * y * 0.1, 4 + y, 54 - Math.floor(y * y * 0.1) * 2, 1, y < 2 ? '#6a7078' : y > 10 ? '#1a1c20' : '#33373d');
      p.rect(62, 5, 21, 4, '#8a5a34');
      p.oval(35, 5, 24, 2, '#c87a34');
      for (let i = 0; i < 9; i++) p.rect(15 + i * 5, 3 + i % 2, 4, 1, i % 3 ? '#f0c878' : '#6aa04a');
    }, 12);
    this.clumps = Array.from({ length: 5 }, (_, i) => painted(stage, 'noodles' + i, 22, 16, (p) => {
      for (let k = 0; k < 7; k++) p.line(2 + k * 2, 3 + (k * 5 + i) % 8, 9 + k * 2 % 11, 13 - (k * 3 + i) % 9, k % 3 ? '#e0a050' : '#ffd890');
      p.rect(6 + i, 5, 3, 2, '#c8442c');
      p.rect(12 - i, 9, 4, 1, '#6aa04a');
    }, 14).setOrigin(0.5));
    this.aim = scene.add.image(0, 0, 'shadow').setDepth(13).setDisplaySize(26, 6).setTint(0xffe08a);
    this.fire = scene.add.particles(this.left + STOVE.fire, this.top + STOVE.floor + 16, 'glow', { speedY: { min: -120, max: -50 }, speedX: { min: -18, max: 18 }, scale: { start: 0.3, end: 0.04 }, lifespan: 420, frequency: 26, tint: [0xffd060, 0xff8a2a, 0xff5a1a], blendMode: 'ADD' }).setDepth(11);
    local(stage, 'singapore', 'lim', this.left - 38, h - 18, 20, 9).setScale(2);
    this.me = stage.me(0, h - 12, 10, 6).setScale(2);
    this.keys = steering(stage);
    stage.press('SPACE E W UP', () => this.toss());
    stage.audio.bed('bonfire', 0.14);
    stage.say('Ten times up. Ten times down. In between you do not close your eyes.', w / 2, 66, 3.6);
    this.draw();
  }

  private toss(): void {
    if (!this.game.toss()) return;
    this.jerk = 0.2;
    this.stage.audio.cue('whoosh', { volume: 0.07 });
    this.stage.audio.cue('sizzle', { volume: 0.08 });
  }

  update(dt: number): void {
    const { game, stage, left, top } = this;
    if (!game.over) {
      this.jerk = Math.max(0, this.jerk - dt);
      const events = game.step(dt, this.keys.x());
      for (const event of events) stage.audio.cue(event === 'caught' ? 'sizzle' : 'splash', { volume: 0.12 });
      if (events.includes('lost')) stage.shout('On the floor', 'bad');
      else if (events.length && !game.flying.length) stage.shout(game.smoke / game.caught > 0.5 ? 'Licked' : 'Caught', 'good');
      if (events.length && !game.flying.length && game.tossed % 2 === 0) stage.say(LIM[game.tossed / 2 % LIM.length], left - 20, top + 108, 2);
      if (game.over) stage.end({ quality: game.quality, score: Math.round(game.quality * 100), words: game.lost < 3 ? '“Not bad”' : game.lost < 9 ? 'Most of a plate' : 'The ceiling has eaten' });
    }
    this.draw();
  }

  private draw(): void {
    const { game, left, top, clumps, stage: { clock } } = this;
    this.pan.setPosition(Math.round(left + game.pan + 7), Math.round(top + STOVE.floor + 14 - this.jerk * 60)).setAngle(this.jerk * -50);
    this.me.setX(Math.round(left + game.pan + ARM));
    for (const [i, image] of clumps.entries()) {
      const clump = game.flying[i];
      image.setVisible(!!clump);
      if (clump) image.setPosition(Math.round(left + clump.x), Math.round(top + clump.y)).setAngle(clock * 260 + i * 80).setTint(clump.seared > 0.25 ? 0xffd0a0 : 0xffffff);
    }
    const next = [...game.flying].sort((a, b) => b.y + b.vy - a.y - a.vy)[0];
    this.aim.setVisible(!!next).setDepth(FRONT);
    if (next) this.aim.setPosition(Math.round(left + next.x), top + STOVE.floor + 22);
    this.fire.setPosition(left + STOVE.fire, top + STOVE.floor + 16);
  }

  view(): ReturnType<Act['view']> {
    const { tossed, caught, lost } = this.game;
    return { title: 'The big pan', stats: [['Tosses', `${tossed} of ${STOVE.tosses}`], ['In the pan', String(caught)], ['Elsewhere', String(lost)]], hint: 'Space: toss · Left and right: be there when it comes down' };
  }
}

function kitchen(p: Pix, w: number, h: number, left: number, top: number): void {
  p.rect(0, 0, w, h, '#2a5a58');
  for (let y = 0; y < h; y += 14) for (let x = (y / 14 % 2) * 14; x < w; x += 28) p.rect(x, y, 27, 13, '#33696a');
  p.rect(0, 28, w, 9, '#8d959c');
  for (let i = 0; i < 10; i++) {
    const x = 20 + i * 44;
    p.rect(x, 37, 1, 8, '#c8d0d4');
    p.oval(x, 51, 8, 6, ['#c8d0d4', '#d8a83a', '#8a5a34'][i % 3]);
  }
  p.box(w - 96, 58, 78, 34, '#f4e6c0', '#ffffff', '#8a7c62');
  for (let i = 0; i < 4; i++) p.rect(w - 88, 65 + i * 6, 30 + i * 11 % 28, 2, '#8a2a2a');
  p.rect(12, 128, 74, 3, '#8a5a34');
  for (let i = 0; i < 7; i++) {
    const tall = 14 + i * 7 % 10;
    p.box(15 + i * 10, 128 - tall, 7, tall, ['#5a2a1a', '#c8442c', '#d8a83a', '#2f6a3a'][i % 4], '#e8c890', '#2a1a14');
    p.rect(16 + i * 10, 124 - (tall >> 1), 5, 3, '#fff6e0');
  }
  p.box(w - 92, 112, 70, 46, '#c8d0d4', '#ffffff', '#5b666c');
  p.rect(w - 88, 116, 62, 38, '#a8dcf0');
  p.rect(w - 88, 138, 62, 16, '#3f8a5a');
  for (let i = 0; i < 5; i++) p.rect(w - 86 + i * 12, 122 + i * 5 % 9, 9, 32 - i * 5 % 9, '#d8e4ea');
  p.rect(w - 58, 116, 2, 38, '#c8d0d4');
  p.box(0, top + STOVE.floor + 14, w, 80, '#8d9aa2', '#d8e2e6', '#5b666c');
  p.oval(left + STOVE.fire, top + STOVE.floor + 18, 34, 6, '#1e1e24');
  p.oval(left + STOVE.fire, top + STOVE.floor + 17, 24, 4, '#ff8a2a');
}
