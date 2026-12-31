import type Phaser from 'phaser';
import { RIPE, Stoves as Rules } from '../rules/stoves.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
const BURNT = ['That is not steam.', 'We could call it smoked.', 'Next door is coughing in rhythm.'];

/** Two pans. The left hand has one, the right hand the other. */
export class Stoves implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly pans: Image[];
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly smoke: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly y: number;

  constructor(private readonly stage: DateStage) {
    const { w, table, scene } = stage;
    this.y = table + 44;
    this.pans = [-84, 84].map(dx => stage.image('date-pan', w / 2 + dx, this.y, DEPTH.things, 2));
    this.pen = stage.pen(DEPTH.things + 1);
    this.smoke = scene.add.particles(0, 0, 'date-puff', { speedX: { min: -14, max: 14 }, speedY: { min: -46, max: -22 }, lifespan: 1300, alpha: { start: 0.7, end: 0 }, scale: { start: 1, end: 3 }, emitting: false }).setDepth(DEPTH.air);
    stage.press('A LEFT', () => this.stir(0));
    stage.press('D RIGHT', () => this.stir(1));
    stage.audio.setLoop('cooking', 0.05);
  }

  private stir(index: number): void {
    const { stage, pans } = this;
    const how = this.rules.stir(index);
    if (!how) return;
    stage.audio.cue(how === 'good' ? 'sizzle' : 'tap', { volume: how === 'good' ? 0.12 : 0.06 });
    stage.scene.tweens.add({ targets: pans[index], angle: index ? 6 : -6, y: this.y - 8, duration: 90, yoyo: true });
    if (how === 'good' && stage.her) stage.her.face = 'smile';
    stage.shout(how === 'good' ? 'Golden' : how === 'early' ? 'Raw' : 'Just in time', how === 'good' ? 'gold' : 'info');
  }

  update(dt: number): void {
    const { rules, stage, smoke, pans } = this;
    const caught = rules.step(dt);
    if (caught !== null) {
      stage.audio.cue('groan', { volume: 0.07 });
      stage.say(BURNT[rules.burnt % BURNT.length], (stage.her ?? stage.him).image.x, stage.table - 120, 1.9);
      if (stage.her) stage.her.face = 'laugh';
    }
    rules.pans.forEach(({ heat, burnt }, i) => {
      const hot = burnt > 0 || heat > RIPE[1];
      pans[i].setFrame(burnt > 0 ? 3 : heat < RIPE[0] ? 0 : heat <= RIPE[1] ? 1 : 2);
      if (Math.random() < (hot ? 0.4 : 0.08)) smoke.setParticleTint(hot ? 0x5a5560 : 0xf4f8ff).emitParticleAt(pans[i].x - 14 + Math.random() * 20, this.y - 28, 1);
    });
    this.dials();
    if (!rules.over) return;
    stage.end({ quality: rules.quality, words: rules.quality > 0.75 ? 'Dinner' : rules.quality > 0.4 ? 'Dinner, mostly' : 'There is bread' });
  }

  /** What each pan is doing, with the good part marked. */
  private dials(): void {
    const { pen, pans, rules, y } = this;
    pen.clear();
    pans.forEach(({ x }, i) => {
      const left = x - 42;
      pen.fillStyle(0x1d1719).fillRect(left - 2, y + 6, 74, 9).fillStyle(0xe8dcc0).fillRect(left, y + 8, 70, 5).fillStyle(0xe0982f).fillRect(left + 70 * RIPE[0], y + 8, 70 * (RIPE[1] - RIPE[0]), 5).fillStyle(0x8a2f24).fillRect(left + 70 * RIPE[1], y + 8, 70 * (1 - RIPE[1]), 5);
      pen.fillStyle(0x1d1719).fillRect(Math.round(left + 70 * Math.min(1, rules.pans[i].heat)) - 2, y + 4, 4, 13);
    });
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return { title: 'Two pans', stats: [['Stirred', String(rules.good)], ['Burnt', String(rules.burnt)], ['On the table in', `${Math.ceil(30 - Math.min(30, rules.time))} s`]], hint: 'A or left stirs the left pan, D or right the right one. Wait until it is golden' };
  }
}
