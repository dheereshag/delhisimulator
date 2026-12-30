import type Phaser from 'phaser';
import { hand, plate, PLATE, steam, tabletop } from '../../../art/trips/table.ts';
import { render } from '../../../art/pix.ts';
import { registerSprite } from '../../../textures.ts';
import { heatOf, MEAL, Plates, RIGHT, SLOTS, type Bite } from '../rules/plates.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
const FRAMES: Readonly<Record<Bite, number>> = { hot: 1, right: 2, cold: 3 };
const SAID: Readonly<Record<Bite, readonly string[]>> = {
  hot: ['Hot. Hot. It is a small sun.', 'I can no longer feel my own name.'], right: ['Yes.', 'This one. This one is the one.', 'Butter to the elbow.'], cold: ['It has given up. So have I, a little.', 'Like eating a letter from the bank.'],
};
/** The colour of the gauge under a plate, by what the bread would do to him. */
const GAUGE: Readonly<Record<Bite, number>> = { hot: 0xe8482f, right: 0xffc83c, cold: 0x7fa0c0 };

/** Forty seconds in the lane where the bread comes faster than the manners. */
export class Eat implements Act {
  private readonly plates = new Plates();
  private readonly dishes: Image[];
  private readonly hand: Image;
  private readonly me: Image;
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly steam: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly top: number;
  private slot = 0;
  private puff = 0;

  constructor(private readonly stage: ActStage) {
    const { scene, w, h } = stage;
    this.top = h - 116;
    stage.scenery({ x: 299 - w / 4, y: 176 - this.top / 2, scale: 2, without: ['metro'] });
    stage.person('gardener', w / 2 - 96, this.top + 8, 5).setScale(2);
    this.me = stage.me(w / 2, this.top + 22, 6).setScale(2);
    scene.add.image(0, this.top, stage.picture('table', tabletop(w, h - this.top))).setOrigin(0).setDepth(7);
    for (const [key, sprite] of Object.entries({ plate, steam })) registerSprite(scene, 'outing-' + key, sprite);
    this.dishes = Array.from({ length: SLOTS }, (_, i) => scene.add.image(this.place(i), this.top + 44, 'outing-plate', 0).setDepth(8));
    this.hand = scene.add.image(0, 0, stage.picture('hand', render(hand))).setOrigin(0.5, 1).setDepth(FRONT);
    this.pen = scene.add.graphics().setDepth(9);
    this.steam = scene.add.particles(0, 0, 'outing-steam', { lifespan: 900, speedY: { min: -26, max: -14 }, speedX: { min: -5, max: 5 }, alpha: { start: 0.7, end: 0 }, scale: { start: 0.8, end: 1.6 }, emitting: false }).setDepth(10);
    stage.press('A LEFT', () => this.move(-1));
    stage.press('D RIGHT', () => this.move(1));
    stage.press('SPACE E ENTER', () => this.bite());
    stage.audio.bed('bazaar', 0.09);
    stage.say('Forty seconds. I bring, you eat. Do not talk to me.', w / 2 - 96, this.top - 44, 3);
  }

  private place(i: number): number {
    const gap = Math.min(PLATE.w + 16, (this.stage.w - PLATE.w) / (SLOTS - 1) - 2);
    return Math.round(this.stage.w / 2 + (i - (SLOTS - 1) / 2) * gap);
  }

  private move(by: number): void {
    this.slot = (this.slot + by + SLOTS) % SLOTS;
    this.stage.audio.cue('tick', { volume: 0.05 });
  }

  private bite(): void {
    const { stage, plates } = this;
    const bite = plates.bite(this.slot);
    if (!bite) return;
    stage.audio.cue(bite === 'hot' ? 'sizzle' : 'crunch', { volume: 0.12, rate: bite === 'cold' ? 0.7 : 1 });
    const words = SAID[bite];
    if (bite !== 'right' || plates.eaten % 4 === 0) stage.say(words[plates.eaten % words.length], stage.w / 2 + 70, this.top - 26, 1.5);
    if (bite === 'hot') stage.scene.cameras.main.shake(160, 0.004);
    stage.shout({ hot: 'Too hot', right: 'Just right', cold: 'Cold' }[bite], { hot: 'bad', right: 'gold', cold: 'info' }[bite] as 'bad');
  }

  update(dt: number): void {
    const { plates, stage } = this;
    if (plates.left > 0) {
      const served = plates.step(dt);
      if (served !== null) this.serve(served);
      if (plates.left <= 0) stage.end({ quality: plates.quality, score: plates.eaten, words: `${plates.eaten} breads` });
    }
    this.draw(dt);
  }

  private serve(slot: number): void {
    this.stage.audio.cue('clank', { volume: 0.03, rate: 1.4 });
    const dish = this.dishes[slot].setY(this.top + 34);
    this.stage.scene.tweens.add({ targets: dish, y: this.top + 44, duration: 160, ease: 'Bounce.easeOut' });
  }

  private draw(dt: number): void {
    const { plates, pen, stage } = this;
    pen.clear();
    this.puff += dt;
    const steams = this.puff > 0.16;
    if (steams) this.puff = 0;
    for (const [i, heat] of plates.heat.entries()) {
      this.dishes[i].setFrame(heat === null ? 0 : FRAMES[heatOf(heat)]);
      if (heat === null) continue;
      this.gauge(this.place(i), this.top + 72, heat);
      if (steams && heat > RIGHT[0]) this.steam.emitParticleAt(this.place(i) - 6 + Math.random() * 14 - 7, this.top + 30, heat > RIGHT[1] ? 2 : 1);
    }
    const busy = plates.chewing > 0;
    this.hand.setPosition(this.place(this.slot), this.top + (busy ? 14 : 24 + Math.round(Math.sin(stage.clock * 7) * 2))).setAlpha(busy ? 0.55 : 1);
    this.me.setY(this.top + 22 + (busy ? Math.floor(stage.clock * 9) % 2 : 0));
    if (busy) pen.fillStyle(0xffffff, 0.85).fillRect(stage.w / 2 - 14, this.top - 42, Math.round(28 * plates.chewing / plates.chewed), 2);
  }

  private gauge(x: number, y: number, heat: number): void {
    const wide = 52;
    this.pen.fillStyle(0x1d1719, 0.85).fillRect(x - wide / 2 - 1, y - 1, wide + 2, 6);
    this.pen.fillStyle(0xffc83c, 0.4).fillRect(x - wide / 2 + Math.round(RIGHT[0] * wide), y, Math.round((RIGHT[1] - RIGHT[0]) * wide), 4);
    this.pen.fillStyle(GAUGE[heatOf(heat)], 1).fillRect(x - wide / 2, y, Math.round(heat * wide), 4);
  }

  view(): ReturnType<Act['view']> {
    const { plates } = this;
    return { title: 'Stuffed Bread Lane', stats: [['Eaten', String(plates.eaten)], ['Seconds', String(Math.ceil(Math.min(MEAL, plates.left)))]], hint: 'Left and right: choose a plate · Space: eat it while it is golden' };
  }
}
