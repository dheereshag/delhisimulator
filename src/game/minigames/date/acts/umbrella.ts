import type Phaser from 'phaser';
import { HER, HIM, Umbrella as Rules } from '../rules/umbrella.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

/** Pixels from the middle of the pavement to its edge. */
const WIDE = 220;

/** One umbrella over two heads, and a wind that cannot make up its mind. */
export class Umbrella implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly left: () => boolean;
  private readonly right: () => boolean;
  private readonly shade: Phaser.GameObjects.Image;
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly drops: Phaser.GameObjects.Particles.ParticleEmitter;
  private said = { him: false, her: false };

  constructor(private readonly stage: DateStage) {
    const { w, table, scene } = stage;
    this.left = stage.hold('A LEFT');
    this.right = stage.hold('D RIGHT');
    stage.sit(0, 300);
    this.shade = stage.image('date-umbrella', w / 2, table - 6, DEPTH.people + 2, 2);
    this.pen = stage.pen(DEPTH.things);
    this.drops = scene.add.particles(0, 0, 'date-drop', { speedX: { min: -30, max: 30 }, speedY: { min: -50, max: -20 }, gravityY: 240, lifespan: 420, emitting: false }).setDepth(DEPTH.air);
    stage.audio.bed('rain', 0.14);
  }

  private get people() { return [['him', this.stage.him, HIM], ...(this.stage.her ? [['her', this.stage.her, HER] as const] : [])] as const; }

  update(dt: number): void {
    const { rules, stage, shade } = this;
    if (rules.step(dt, Number(this.right()) - Number(this.left()))) stage.audio.cue('whoosh', { volume: 0.05 + Math.abs(rules.wind) * 0.06 });
    shade.setX(Math.round(stage.w / 2 + rules.at * WIDE)).setAngle(rules.at * 9 + rules.wind * 5);
    for (const [who, actor, x] of this.people) {
      if (rules.dry(x) || rules.over) continue;
      this.drops.emitParticleAt(actor.image.x - 24 + Math.random() * 48, stage.table - 108, 1);
      actor.face = 'surprised';
      if (!this.said[who]) stage.say(who === 'her' ? 'That is my ear. My ear is outside.' : 'You are getting wet. Come here.', stage.her!.image.x, stage.table - 124, 2);
      this.said[who] = true;
    }
    this.vane();
    if (rules.over) stage.end({ quality: rules.quality, words: rules.quality > 0.8 ? 'Dry, both of you' : rules.quality > 0.45 ? 'One wet shoulder each' : 'Soaked' });
  }

  /** What the wind does now, and paler what it does next. */
  private vane(): void {
    const { pen, rules, stage: { w, table } } = this;
    pen.clear();
    for (const [wind, y, alpha] of [[rules.wind, table + 34, 1], [rules.next, table + 52, 0.45]] as const) {
      const long = Math.round(wind * 80);
      pen.fillStyle(0xf4f8ff, alpha).fillRect(Math.min(w / 2, w / 2 + long), y, Math.abs(long), 5);
      if (long) pen.fillTriangle(w / 2 + long, y - 5, w / 2 + long, y + 10, w / 2 + long + Math.sign(long) * 11, y + 2);
    }
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return {
      title: 'One umbrella', stats: [['Home in', `${Math.ceil(30 - Math.min(30, rules.time))} s`]], hint: 'A and D, or left and right, against the wind. The pale arrow is the next gust',
      meters: [{ label: 'She is dry', value: 1 - rules.wet.her, tone: rules.wet.her > 0.4 ? 'bad' : 'good' }, { label: 'You are dry', value: 1 - rules.wet.him, tone: rules.wet.him > 0.4 ? 'bad' : 'good' }],
    };
  }
}
