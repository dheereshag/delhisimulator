import type Phaser from 'phaser';
import { littleKey } from '../../../art/dating/little.ts';
import { Stones as Rules } from '../rules/stones.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

const HERS = ['Seven years of practice. I had a boring village.', 'It is all in the wrist. And in the stone. And in me.', 'I am not counting. Six.'];

/** The pond by itself, two people on the edge of it, and rings that take their time. */
export class Stones implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly stone: Phaser.GameObjects.Image;
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly rings: { x: number; y: number; age: number }[] = [];
  private touched = 0;
  private readonly bank: number;

  constructor(private readonly stage: DateStage) {
    const { w, h } = stage;
    stage.bare();
    this.bank = h - 44;
    stage.little(stage.his, 46, this.bank + 14, 9);
    if (stage.who) stage.little(littleKey(stage.who, stage.clothes!), 88, this.bank + 24, 9);
    this.pen = stage.pen(DEPTH.far);
    this.stone = stage.image('date-stone', w, 0, DEPTH.things + 1, 2).setOrigin(0.5).setVisible(false);
    stage.press('E SPACE ENTER', () => this.press());
    stage.audio.bed('birds', 0.05);
  }

  private press(): void {
    const did = this.rules.press();
    if (did) this.stage.audio.cue(did === 'power' ? 'tick' : 'whoosh', { volume: 0.07 });
    if (did === 'thrown') this.touched = 0;
  }

  update(dt: number): void {
    const { rules, stage } = this;
    const event = rules.step(dt);
    if (event === 'hers' && !stage.who) stage.shout(`${rules.his.at(-1)} skips`, 'good');
    else if (event === 'hers') {
      this.touched = 0;
      stage.shout(rules.his.at(-1) ? `${rules.his.at(-1)} skips` : 'Plop', rules.his.at(-1)! > 4 ? 'gold' : 'info');
    } else if (event === 'landed' && stage.who && rules.hers.length % 2) stage.say(HERS[rules.hers.length % 3], 96, this.bank - 36, 2.4);
    this.fly();
    this.draw(dt);
    if (rules.over) stage.end({ quality: rules.quality, words: `Best: ${Math.max(...rules.his)} skips` });
  }

  private fly(): void {
    const { rules, stone, stage: { w, audio } } = this;
    const flying = (rules.phase === 'fly' || rules.phase === 'hers' && !!this.stage.who);
    stone.setVisible(flying);
    if (!flying) return;
    const hops = rules.flown * (rules.skips + 1);
    const far = 1 - (1 - rules.flown) ** 1.5;
    const x = 70 + far * (w - 130);
    const y = this.bank - 24 - far * 52;
    stone.setPosition(Math.round(x), Math.round(y - Math.sin((hops % 1) * Math.PI) * 26 * (1 - far * 0.8)));
    if (Math.floor(hops) <= this.touched) return;
    this.touched = Math.floor(hops);
    this.rings.push({ x, y, age: 0 });
    audio.cue('splash', { volume: 0.05, rate: 1.2 + this.touched * 0.06 });
  }

  private draw(dt: number): void {
    const { pen, stage: { w, h, clock }, bank } = this;
    pen.clear().fillStyle(0x3f7488, 0.93).fillRect(0, bank - 100, w, 110).fillStyle(0x6b7f4a).fillRect(0, bank + 2, w, h).fillStyle(0x8fa35c).fillRect(0, bank + 2, w, 3);
    pen.fillStyle(0xd8e8e0, 0.32);
    for (let i = 0; i < 26; i++) pen.fillRect(Math.round((i * 73 + Math.sin(clock * 0.7 + i) * 8) % w), bank - 94 + (i * 29) % 92, 12 + i % 5 * 4, 1);
    for (const ring of this.rings) {
      ring.age += dt;
      if (ring.age < 2) pen.lineStyle(1, 0xf0f8f4, 1 - ring.age / 2).strokeEllipse(ring.x, ring.y, 8 + ring.age * 34, 3 + ring.age * 11);
    }
    this.gauge();
  }

  private gauge(): void {
    const { pen, rules, stage: { w, h } } = this;
    if (rules.phase !== 'power' && rules.phase !== 'angle') return;
    const [left, top, wide] = [w / 2 - 80, h - 52, 160];
    const best = Rules.BEST[rules.phase];
    pen.fillStyle(0x1d1719).fillRect(left - 3, top - 3, wide + 6, 15).fillStyle(0x5a6a78).fillRect(left, top, wide, 9);
    for (const [half, color] of [[0.16, 0xc9a24a], [0.06, 0x7fd08a]] as const) pen.fillStyle(color).fillRect(left + wide * (best - half), top, wide * half * 2, 9);
    pen.fillStyle(0xfff3c8).fillRect(Math.round(left + wide * rules.needle) - 2, top - 5, 4, 19);
  }

  view(): ReturnType<Act['view']> {
    const { rules, stage: { who } } = this;
    const list = (all: readonly number[]): string => all.join('  ') || '-';
    return {
      title: 'Flat stones', stats: [['You', list(rules.his)], ...(who ? [['Her', list(rules.hers)] as const] : [])],
      hint: rules.phase === 'power' ? 'E when the arm is right' : rules.phase === 'angle' ? 'E again when it is flat' : `${rules.left} stones left in your pocket`,
    };
  }
}
