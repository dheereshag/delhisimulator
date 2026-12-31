import type Phaser from 'phaser';
import { Horn as Rules } from '../rules/alps.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';
import { backcloth, local, painted, type Image } from './kit.ts';

const PACE = 46;
const ROW = 19;
const RATES = [0.5, 0.63, 0.75, 1] as const;
const ECHO = 0.9;

/** Three and a half metres of wood, and a mountain that answers. */
export class Horn implements Act {
  private readonly game = new Rules();
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly me: Image;
  private readonly cow: Image;
  private readonly held: () => boolean;
  private readonly top: number;
  private hum = 0;
  private echo: { at: number; rate: number }[] = [];

  constructor(private readonly stage: ActStage) {
    const { w, h, scene } = stage;
    this.top = 62;
    backcloth(stage, 'alps', { x: 1040 - w, y: 300 - h, scale: 1, without: ['horn', 'sledge', 'telescope'] });
    painted(stage, 'longhorn', 118, 30, (p) => {
      for (let i = 0; i < 100; i++) p.rect(i, 4 + i * 0.17, 1, 2 + i * 0.045, i % 14 === 0 ? '#5a3a22' : '#b87a44');
      p.oval(106, 23, 9, 6, '#c88a50');
      p.oval(110, 22, 5, 4, '#4a2a18');
    }, 20).setPosition(w / 2 + 18, h - 24);
    this.me = stage.me(w / 2 - 48, h - 22, 21, 9);
    this.cow = painted(stage, 'cow', 26, 18, (p) => {
      p.box(4, 5, 17, 8, '#c89a6a', '#e8c49a', '#8a6440');
      p.rect(19, 2, 6, 6, '#c89a6a');
      for (const x of [5, 9, 15, 18]) p.rect(x, 13, 2, 5, '#6a4a30');
      p.rect(21, 8, 3, 3, '#e8c04a');
    }, 19).setPosition(w - 60, h - 50);
    local(stage, 'alps', 'annemarie', w / 2 - 90, h - 26, 19, 9);
    this.pen = scene.add.graphics().setDepth(FRONT);
    this.held = stage.hold('SPACE E');
    stage.press('W UP', () => this.game.bend(1));
    stage.press('S DOWN', () => this.game.bend(-1));
    stage.audio.bed('wind', 0.07);
    stage.say('It has four notes. The rest is mountain.', w / 2 - 80, h - 60, 3);
  }

  update(dt: number): void {
    const { game, stage } = this;
    if (!game.over) {
      game.step(dt, this.held());
      this.sound(dt);
      if (game.over) stage.end({ quality: game.quality, score: Math.round(game.quality * 100), words: game.quality > 0.75 ? 'The mountain has answered' : game.quality > 0.4 ? 'Two cows have looked up' : 'The mountain asks who that was' });
    }
    this.cow.setAngle(game.blowing && !game.note ? 4 : 0).y = stage.h - 50 - (game.blowing && Math.floor(stage.clock * 3) % 2 ? 1 : 0);
    this.me.setFrame(game.blowing ? 9 : 10);
    this.draw();
  }

  /** A bell, slowed down until it is a horn, and once more from the other side of the valley. */
  private sound(dt: number): void {
    const { game, stage: { audio, clock } } = this;
    this.hum -= dt;
    if (game.blowing && this.hum <= 0) {
      this.hum = 0.42;
      const rate = RATES[game.pitch];
      const right = game.note?.pitch === game.pitch;
      audio.cue(right ? 'bell' : 'groan', { volume: right ? 0.12 : 0.05, rate });
      if (right) this.echo.push({ at: clock + ECHO, rate });
    }
    if (!game.blowing) this.hum = Math.min(this.hum, 0.03);
    if (this.echo[0]?.at < clock) audio.cue('bell', { volume: 0.04, rate: this.echo.shift()!.rate * 0.99 });
  }

  private draw(): void {
    const { pen, game, top, stage: { w } } = this;
    const line = Math.round(w * 0.28);
    const yOf = (pitch: number): number => top + (3 - pitch) * ROW;
    pen.clear().fillStyle(0x1e2a3a, 0.62).fillRect(24, top - 8, w - 48, ROW * 4 + 10);
    for (let i = 0; i < 4; i++) pen.fillStyle(0xffffff, i === game.pitch ? 0.3 : 0.12).fillRect(30, yOf(i) + 4, w - 60, i === game.pitch ? 3 : 1);
    for (const { from, long, pitch } of game.notes) {
      const x = line + (from - game.now) * PACE;
      const [left, right] = [Math.max(30, x), Math.min(w - 30, x + long * PACE)];
      if (right <= left) continue;
      const playing = game.blowing && pitch === game.pitch && game.now >= from && game.now < from + long;
      pen.fillStyle(playing ? 0xffe08a : 0xc88a50, 1).fillRect(left, yOf(pitch), right - left, 10).fillStyle(0xffffff, 0.4).fillRect(left, yOf(pitch), right - left, 2);
    }
    pen.fillStyle(0xffffff, 0.9).fillRect(line, top - 6, 2, ROW * 4 + 6).fillStyle(game.blowing ? 0xffd24a : 0xffffff, 1).fillCircle(line + 1, yOf(game.pitch) + 5, 6);
  }

  view(): ReturnType<Act['view']> {
    const { breath } = this.game;
    return { title: 'The long horn', stats: [], meters: [{ label: 'Breath', value: Math.round(breath * 20) / 20, tone: breath > 0.3 ? 'good' : 'bad' }], hint: 'Up and down: the note · Hold Space: blow while it lasts, breathe in between' };
  }
}
