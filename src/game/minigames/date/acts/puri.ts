import type Phaser from 'phaser';
import { WATER } from '../../../art/dating/props.ts';
import { Puri as Rules, WATERS, type Water } from '../rules/puri.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
const NAMES: Readonly<Record<Water, string>> = { mint: 'Mint', tamarind: 'Tamarind', garlic: 'Garlic', lemon: 'Lemon' };
const WRONG = ['That is the one after.', 'Interesting. Not mine, but interesting.', 'My nose is running. Thank you.'];

/** She says the order once. Three shells are on the counter, and each is leaking. */
export class Puri implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly shells: Image[];
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly y: number;
  private named = -1;

  constructor(private readonly stage: DateStage) {
    const { w, table } = stage;
    this.y = table + 52;
    this.shells = [-62, 0, 62].map(dx => stage.image('date-puri-mint', w / 2 + dx, this.y, DEPTH.things + 1, 2).setVisible(false));
    this.pen = stage.pen();
    stage.press('A LEFT', () => this.move(-1));
    stage.press('D RIGHT', () => this.move(1));
    stage.press('E SPACE ENTER', () => this.pass());
    stage.audio.bed('bazaar', 0.05);
  }

  private move(by: number): void { this.rules.move(by); this.stage.audio.cue('tick', { volume: 0.05 }); }

  private pass(): void {
    const { rules, stage } = this;
    const shell = this.shells[rules.chosen];
    const { x, texture: { key } } = shell;
    const good = rules.pass();
    if (good === null) return;
    const flying = stage.image(key, x, this.y, DEPTH.paper - 1, 2);
    stage.scene.tweens.add({ targets: flying, x: stage.her!.image.x, y: stage.table - 34, scale: 1, duration: 260, onComplete: () => flying.destroy() });
    stage.audio.cue(good ? 'crunch' : 'error', { volume: 0.1 });
    stage.her!.face = good ? 'laugh' : 'surprised';
    if (!good) stage.say(WRONG[rules.asked % WRONG.length], stage.her!.image.x, stage.table - 120, 1.5);
  }

  update(dt: number): void {
    const { rules, stage } = this;
    const event = rules.step(dt);
    if (event === 'pass') { stage.shout('Now you', 'info'); this.named = -1; }
    if (event === 'broken') {
      stage.audio.cue('splash', { volume: 0.12 });
      stage.her!.face = 'down';
      stage.shout('It gave way', 'bad');
    }
    this.name();
    this.draw();
    if (rules.over) stage.end({ quality: rules.quality, words: `${rules.right} of ${rules.asked}` });
  }

  private name(): void {
    const { rules, stage } = this;
    const { naming } = rules;
    if (naming === null || naming === this.named) return;
    this.named = naming;
    const her = stage.her!;
    her.face = 'smile';
    her.talking = 0.6;
    stage.audio.cue('pop', { volume: 0.06, rate: 0.9 + WATERS.indexOf(rules.order[naming]) * 0.15 });
    stage.say((naming ? 'then ' : '') + NAMES[rules.order[naming]].toLowerCase().replace(/^./, first => naming ? first : first.toUpperCase()), her.image.x, stage.table - 120, 1.05);
  }

  private draw(): void {
    const { rules, pen, shells, y } = this;
    const passing = rules.phase === 'pass' && !rules.over;
    pen.clear();
    shells.forEach((shell, i) => {
      shell.setVisible(passing);
      if (!passing) return;
      const picked = i === rules.chosen;
      shell.setTexture('date-puri-' + rules.plate[i]).setY(y - (picked ? 6 : 0)).setX(this.stage.w / 2 + (i - 1) * 62 + (rules.crisp < 0.3 ? Math.round(Math.sin(this.stage.clock * 50)) : 0));
      if (picked) pen.fillStyle(0xfff3c8).fillTriangle(shell.x - 6, y + 14, shell.x + 6, y + 14, shell.x, y + 6);
      const drop = (this.stage.clock * 40 + i * 17) % 30;
      if (rules.crisp < 0.65) pen.fillStyle(Number('0x' + WATER[rules.plate[i]].slice(1))).fillRect(shell.x - 1, y + drop, 2, 4);
    });
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return {
      title: 'Pass her the right one', stats: [['Right', `${rules.right} of ${rules.asked}`], ['Plate', `${Math.min(3, rules.round + 1)} of 3`]],
      hint: rules.phase === 'told' ? 'Listen. She says it once' : `Number ${rules.index + 1} of ${rules.order.length}. Left and right to choose, E to pass it`,
      meters: rules.phase === 'pass' ? [{ label: 'Shell', value: rules.crisp, tone: rules.crisp < 0.3 ? 'bad' : 'gold' }] : [],
    };
  }
}
