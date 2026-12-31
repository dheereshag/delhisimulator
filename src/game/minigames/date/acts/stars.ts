import type Phaser from 'phaser';
import { littleKey } from '../../../art/dating/little.ts';
import { Stars as Rules } from '../rules/stars.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

/** Screen pixels to one of a figure's. */
const BIG = 3;
const capital = (name: string): string => name[0].toUpperCase() + name.slice(1);

/** A bed in a field. She draws on the sky with one finger, and then he does. */
export class Stars implements Act {
  private readonly rules: Rules;
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly held: Record<'left' | 'right' | 'up' | 'down', () => boolean>;
  private readonly from: { x: number; y: number };
  private readonly dust: { x: number; y: number; size: number }[];

  constructor(private readonly stage: DateStage) {
    const { w, h } = stage;
    this.rules = new Rules(stage.state.day, Math.random);
    stage.bare();
    this.from = { x: Math.round(w / 2 - 31 * BIG), y: 46 };
    this.dust = Array.from({ length: 170 }, () => ({ x: Math.random() * w, y: Math.random() * (h - 50), size: Math.random() < 0.12 ? 2 : 1 }));
    const sky = stage.pen(DEPTH.far);
    sky.fillGradientStyle(0x0b1030, 0x0b1030, 0x27305c, 0x27305c).fillRect(0, 0, w, h);
    sky.fillStyle(0x10131f).fillRect(0, h - 30, w, 30);
    for (let x = 0; x < w; x += 5) sky.fillRect(x, h - 34 - (x * 7) % 6, 3, 8);
    stage.image('date-bed', w / 2, h - 12, DEPTH.things, 2);
    const seat = (key: string, dx: number): void => { stage.little(key, w / 2 + dx, h - 26, 12, DEPTH.things - 1).setTint(0x7f86b8); };
    seat(stage.his, -26);
    if (stage.who) seat(littleKey(stage.who, stage.clothes!), 26);
    this.pen = stage.pen(DEPTH.things + 1);
    this.held = { left: stage.hold('A LEFT'), right: stage.hold('D RIGHT'), up: stage.hold('W UP'), down: stage.hold('S DOWN') };
    stage.press('E SPACE ENTER', () => this.point());
    stage.audio.bed('night', 0.1);
  }

  private point(): void {
    const { rules, stage } = this;
    const name = capital(rules.figure.also);
    const did = rules.point();
    if (!did) return;
    stage.audio.cue(did === 'wrong' ? 'tap' : 'bell', { volume: 0.05, rate: did === 'wrong' ? 0.7 : 0.9 + rules.right * 0.03 });
    if (did === 'figure') stage.shout(name, 'gold');
  }

  update(dt: number): void {
    const { rules, stage, held } = this;
    if (rules.step(dt, Number(held.right()) - Number(held.left()), Number(held.down()) - Number(held.up())) === 'trace') stage.shout('Now you', 'info');
    this.draw();
    if (rules.over) stage.end({ quality: rules.quality, words: rules.index >= rules.figures.length ? 'You know the way home' : 'Clouds, probably' });
  }

  private place([x, y]: readonly [number, number]): [number, number] { return [this.from.x + x * BIG, this.from.y + y * BIG]; }

  private draw(): void {
    const { rules, pen, stage: { clock } } = this;
    pen.clear();
    for (const { x, y, size } of this.dust) pen.fillStyle(0xd8dcff, 0.35 + 0.35 * Math.sin(clock * 1.4 + x)).fillRect(Math.round(x), Math.round(y), size, size);
    if (rules.over) return;
    const { points, lines } = rules.figure;
    const shown = rules.phase === 'show' ? lines.filter((_, i) => i < (clock ? (rules.clock - 0.8) / 0.4 : 0)) : lines.filter((_, i) => rules.made.has(i));
    pen.lineStyle(2, rules.phase === 'show' ? 0xf0b080 : 0xfff3c8, 0.85);
    for (const [a, b] of shown) pen.lineBetween(...this.place(points[a]), ...this.place(points[b]));
    for (const point of points) {
      const [x, y] = this.place(point);
      pen.fillStyle(0xffffff).fillRect(x - 2, y - 2, 5, 5).fillStyle(0xbfd0ff, 0.6).fillRect(x - 5, y, 11, 1).fillRect(x, y - 5, 1, 11);
    }
    if (rules.phase === 'trace') this.finger();
  }

  private finger(): void {
    const { rules, pen } = this;
    const [x, y] = this.place([rules.at.x, rules.at.y]);
    if (rules.begun !== null) pen.lineStyle(1, 0xfff3c8, 0.6).lineBetween(...this.place(rules.figure.points[rules.begun]), x, y);
    pen.lineStyle(2, rules.under === null ? 0xffffff : 0xffc04a).strokeCircle(x, y, rules.under === null ? 6 : 10);
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return {
      title: capital(rules.figure.also), stats: [['Figure', `${Math.min(rules.figures.length, rules.index + 1)} of ${rules.figures.length}`], ['Lines', `${rules.made.size} of ${rules.figure.lines.length}`]],
      hint: rules.phase === 'show' ? 'Remember the lines' : 'Move with the arrow keys. E on a star, then E on the next',
    };
  }
}
