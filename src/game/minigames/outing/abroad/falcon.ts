import type Phaser from 'phaser';
import type { Pix } from '../../../art/pix.ts';
import { LURE, Lure, PASSES, type Pass } from '../rules/tropics.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';
import { backcloth, local, painted, type Image } from './kit.ts';

const WORDS: Readonly<Record<Pass, string>> = { early: 'Too soon', clean: 'Under her feet', taken: 'She has it', landed: 'On the glove' };
const SALEM: Readonly<Record<Pass, string>> = { early: 'She has seen it coming. She is not a pigeon.', clean: 'Yes! Now she is angry. Good.', taken: 'She has eaten your lure. She says thank you.', landed: 'Do not move. Do not breathe. … You may breathe.' };

/** She comes out of the sun. One has to wait until it is nearly too late. */
export class Falcon implements Act {
  private readonly game = new Lure(Math.random);
  private readonly bird: Image;
  private readonly shade: Image;
  private readonly me: Image;
  private readonly pen: Phaser.GameObjects.Graphics;
  private side = 1;
  private pulled = 0;
  private result: Pass | null = null;

  constructor(private readonly stage: ActStage) {
    const { w, h, scene } = stage;
    backcloth(stage, 'dubai', { x: 1040 - w, y: 300 - h, scale: 1, without: ['tent', 'fire', 'camel', 'perch', 'rug'] });
    this.bird = painted(stage, 'falcon', 96, 24, falcon, FRONT + 1).setOrigin(0.5);
    for (const i of [0, 1]) this.bird.texture.add(String(i), 0, i * 48, 0, 48, 24);
    this.shade = scene.add.image(0, 0, 'shadow').setDepth(9);
    this.me = stage.me(w / 2, h - 34, 20, 0).setScale(2);
    local(stage, 'dubai', 'salem', w / 2 - 92, h - 40, 19, 9).setScale(2);
    this.pen = scene.add.graphics().setDepth(FRONT);
    stage.press('SPACE E', () => this.pull());
    stage.audio.bed('wind', 0.12);
    stage.say('Five times you take it away. The sixth time, you give.', w / 2 - 60, h - 110, 3.6);
    this.draw();
  }

  private pull(): void {
    const pass = this.game.pull();
    if (pass) this.happen(pass);
  }

  private happen(pass: Pass): void {
    const { stage } = this;
    this.result = pass;
    this.pulled = 0.5;
    stage.audio.cue(pass === 'clean' ? 'whoosh' : pass === 'landed' ? 'wings' : 'groan', { volume: 0.14 });
    stage.shout(WORDS[pass], pass === 'landed' ? 'gold' : pass === 'clean' ? 'good' : 'bad');
    stage.say(SALEM[pass], stage.w / 2 - 90, stage.h - 100, 2.2);
  }

  update(dt: number): void {
    const { game, stage } = this;
    if (!game.over) {
      const { round } = game;
      const pass = game.step(dt);
      if (pass) this.happen(pass);
      if (game.round !== round) {
        this.side *= -1;
        this.result = null;
        if (game.last) stage.shout('Now the glove', 'gold');
      }
      if (game.over) stage.end({ quality: game.quality, score: Math.round(game.quality * 100), words: game.landed ? 'She weighs nothing at all' : 'She sits on the car' });
    }
    this.pulled = Math.max(0, this.pulled - dt);
    this.draw();
  }

  private draw(): void {
    const { game: { eta, last, landed, over }, side, stage: { w, h, clock }, me, bird, pen, result } = this;
    const hand = { x: me.x + 16, y: me.y - 34 };
    const swing = clock * 7;
    const lure = last ? hand : { x: hand.x + Math.cos(swing) * (this.pulled ? 14 : 38), y: hand.y + Math.sin(swing) * (this.pulled ? 8 : 14) + 8 - this.pulled * 40 };
    // Far away she is a dot in the sun, and then she is not
    const far = Math.max(0, eta) / LURE.flight;
    const past = eta < 0 ? -eta : 0;
    const settled = landed && last;
    const x = settled ? hand.x + 6 : hand.x - side * (far * w * 0.62 - past * 260);
    const y = settled ? hand.y - 8 : hand.y - 6 - Math.sin(Math.min(1, far * 1.2) * Math.PI / 2) * 130 - past * 120;
    bird.setPosition(Math.round(x), Math.round(y)).setFlipX(side < 0 && !settled).setScale(settled ? 1 : 0.35 + (1 - far) * 1.15).setFrame(String(settled ? 1 : eta < 0.9 && eta > 0 ? 1 : Math.floor(clock * 9) % 2)).setVisible(!over || settled);
    this.shade.setPosition(x, h - 34).setDisplaySize(14 + (1 - far) * 20, 7).setAlpha(0.2 + (1 - far) * 0.5).setVisible(!settled);
    me.setFrame(last ? 0 : Math.floor(clock * 3) % 2);
    const close = eta < LURE.early && eta > LURE.late && !result;
    pen.clear().lineStyle(1, 0x5a4a34, 1);
    if (!last && result !== 'taken') pen.lineBetween(hand.x, hand.y, lure.x, lure.y).fillStyle(0xa8442c, 1).fillRect(lure.x - 4, lure.y - 3, 9, 6).fillStyle(0xf4f1ea, 1).fillRect(lure.x + 2, lure.y - 5, 3, 3);
    if (last) pen.fillStyle(0x8a5a34, 1).fillRect(hand.x - 4, hand.y - 2, 12, 9);
    pen.lineStyle(2, close ? 0xffd24a : 0xffffff, close ? 1 : 0.35).strokeCircle(lure.x, lure.y, 12 + Math.max(0, eta) * 22);
  }

  view(): ReturnType<Act['view']> {
    const { round, clean, last } = this.game;
    return { title: 'Moza', stats: [['Pass', `${Math.min(PASSES, round + 1)} of ${PASSES}`], ['Clean', String(clean)]], hint: last ? 'Space, at the last moment: hold out the glove' : 'Space, at the last moment: pull the lure away' };
  }
}

/** Two pictures: wings up, and folded for the dive. */
function falcon(p: Pix): void {
  for (const x of [0, 48]) {
    p.oval(x + 24, 13, 11, 4, '#8a6a4a');
    p.oval(x + 25, 15, 8, 2, '#e8d8b8');
    p.oval(x + 36, 11, 4, 3, '#5a4230');
    p.rect(x + 39, 11, 3, 2, '#e8c04a');
    p.dot(x + 37, 10, '#ffffff');
    p.rect(x + 7, 12, 9, 3, '#5a4230');
  }
  for (let i = 0; i < 11; i++) {
    p.rect(17 + i * 0.5, 11 - i, 12 - i * 0.7, 1, i % 3 ? '#8a6a4a' : '#5a4230');
    p.rect(48 + 14 + i, 8 + i * 0.3, 8, 3, i % 3 ? '#8a6a4a' : '#5a4230');
  }
}
