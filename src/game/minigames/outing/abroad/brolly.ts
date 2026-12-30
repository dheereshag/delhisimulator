import type Phaser from 'phaser';
import { BRIDGE, Shelter } from '../rules/london.ts';
import type { Scenery } from '../scenery.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';
import { backcloth, local, painted, steering, type Image, type Steering } from './kit.ts';

const FROM = 330;
const PUDDLE = 0.42;
const LADY = ['My husband proposed on this corner. In this rain, I think. It has not stopped since.', 'A little to the left, dear. The rain, not you.', 'Do you know that you are very tall? No? Somebody should have told you.', 'Eighty-nine. I have been wet more often than you have been hungry.'];
const DROPS = 90;

/** One umbrella, two people, and rain that has not made up its mind. */
export class Brolly implements Act {
  private readonly game = new Shelter(Math.random);
  private readonly street: Scenery;
  private readonly me: Image;
  private readonly lady: Image;
  private readonly brolly: Image;
  private readonly rain: Phaser.GameObjects.Graphics;
  private readonly keys: Steering;
  private readonly drops = Array.from({ length: DROPS }, () => ({ x: Math.random(), y: Math.random(), pace: 0.8 + Math.random() * 0.5 }));
  private said = 0;

  constructor(private readonly stage: ActStage) {
    const { w, h, scene } = stage;
    this.street = backcloth(stage, 'london', { x: FROM, y: 300 - h - 24, scale: 1 });
    this.me = stage.me(w * 0.4, h - 26, 20, 9).setScale(2);
    this.lady = local(stage, 'london', 'cardigan', w * 0.4 + 24, h - 24, 21, 9).setScale(2);
    this.brolly = painted(stage, 'brolly', 96, 72, (p) => {
      p.rect(47, 8, 2, 60, '#6a4a30');
      for (let y = 0; y < 24; y++) {
        const half = Math.round(Math.sqrt(1 - ((24 - y) / 25) ** 2) * 46);
        p.rect(48 - half, 3 + y, half * 2, 1, y < 5 ? '#e8786a' : '#c8342c');
      }
      for (let i = 0; i < 5; i++) p.rect(4 + i * 19, 26, 13, 2, '#8a1e1a');
      p.rect(47, 0, 2, 4, '#e8c04a');
    }, 24).setOrigin(0.5, 0.95);
    this.rain = scene.add.graphics().setDepth(FRONT);
    this.keys = steering(stage);
    stage.press('SPACE E W UP', () => { if (this.game.jump()) stage.audio.cue('whoosh', { volume: 0.05 }); });
    stage.audio.bed('rain', 0.24);
    stage.say('Would you be so kind? It is only over there.', w * 0.5, 100, 3);
    this.draw();
  }

  update(dt: number): void {
    const { game, stage } = this;
    if (!game.over) {
      const event = game.step(dt, this.keys.x());
      if (event === 'splash') {
        stage.audio.cue('splash', { volume: 0.12 });
        stage.shout('The puddle', 'bad');
      } else if (event === 'gust') stage.audio.cue('whoosh', { volume: 0.04, rate: 0.6 });
      if (game.x > 120 + this.said * 210) stage.say(LADY[this.said++ % LADY.length], this.lady.x + 30, this.lady.y - 100, 4);
      if (game.over) stage.end({ quality: game.quality, score: Math.round(game.quality * 100), words: game.dry > 0.75 ? 'Bone dry, the lady says' : game.dry > 0.35 ? 'Only a little damp, dear' : 'We have swum' });
    }
    for (const drop of this.drops) {
      drop.y += drop.pace * dt * 1.9;
      if (drop.y > 1) Object.assign(drop, { y: 0, x: Math.random() });
    }
    this.draw();
  }

  private draw(): void {
    const { game, stage: { w, h }, me, lady, brolly } = this;
    this.street.look(FROM + game.x * 0.44);
    const hop = Math.sin(game.hop / 0.8 * Math.PI) * 16;
    const step = 10 + Math.floor(game.x / 6) % 2;
    me.setY(h - 26 - hop).setFrame(step);
    lady.setY(h - 24 - hop).setFrame(`cardigan:${10 + Math.floor(game.x / 6 + 0.5) % 2}`);
    brolly.setPosition(me.x + 14, me.y - 18).setRotation(game.lean * 0.62);
    this.pour(w, h);
  }

  /** The drops lean as the wind does, and none of them falls through the umbrella. */
  private pour(w: number, h: number): void {
    const { rain, game, me, brolly } = this;
    const slant = -game.rain * 0.62;
    rain.clear();
    for (const { at } of game.puddles) {
      const x = me.x + 14 + (at - game.x) / PUDDLE;
      if (x > -30 && x < w + 30) rain.fillStyle(0x9fb8c8, 0.55).fillEllipse(x, h - 22, 40, 7).fillStyle(0xe8f2f8, 0.6).fillEllipse(x - 6, h - 23, 14, 2);
    }
    rain.lineStyle(1, 0xd8e8f4, 0.7);
    for (const { x, y } of this.drops) {
      const py = y * h;
      const px = ((x * (w + 160) + (py - h) * slant) % (w + 80) + w + 80) % (w + 80) - 40;
      const under = Math.abs(px - brolly.x - (py - brolly.y) * slant) < 40 && py > brolly.y - 48;
      if (!under) rain.lineBetween(px, py, px + 8 * slant, py + 8);
    }
  }

  view(): ReturnType<Act['view']> {
    const { dry, x, splashes } = this.game;
    return { title: 'One umbrella', stats: [['To the corner', `${Math.max(0, Math.round((BRIDGE.long - x) / 10))} m`], ['Puddles met', String(splashes)]], meters: [{ label: 'The lady, dry', value: Math.round(dry * 20) / 20, tone: dry > 0.5 ? 'good' : 'bad' }], hint: 'Left and right: lean it into the rain · Space: over the puddle' };
  }
}
