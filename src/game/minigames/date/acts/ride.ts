import type Phaser from 'phaser';
import { overlayFrame, pillionSheet } from '../../../art/gig/pillion.ts';
import { cup } from '../../../art/dating/props.ts';
import { APPEARANCE } from '../../../art/dating/wardrobe.ts';
import { registerSprite, scooterTexture } from '../../../textures.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';
import { LENGTH, Ride as Rules } from '../rules/ride.ts';

type Image = Phaser.GameObjects.Image;
/** Where on the screen the scooter is while the road goes by, and pixels of screen to one of road. */
const [HERE, SCALE] = [0.26, 2];
const WORDS = { bump: 'A bump. The tea remembers it.', cow: 'She lives here. You are the visitor.' } as const;

/** The road from the side, and the two cups, large, because they are what matters. */
export class Ride implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly gas: () => boolean;
  private readonly brake: () => boolean;
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly bike: Image;
  private readonly back: Image | null = null;
  private readonly cow: Image;
  private readonly cups: Image[];
  private readonly trees: Image[];
  private readonly road: number;

  constructor(private readonly stage: DateStage) {
    const { w, h, scene, state } = stage;
    stage.bare();
    this.road = h - 96;
    this.gas = stage.hold('D RIGHT');
    this.brake = stage.hold('A LEFT SPACE');
    this.pen = stage.pen(DEPTH.far);
    this.trees = [0, 1, 2, 3, 4].map(i => stage.image('tree', i * 150, this.road - 8, DEPTH.far + 1, 1));
    this.bike = scene.add.image(w * HERE, this.road + 34, scooterTexture(scene, state, 'riding'), 0).setScale(3).setDepth(DEPTH.things);
    if (stage.who) this.back = this.passenger(stage);
    this.cow = stage.image('cow', -99, this.road + 18, DEPTH.things + 1, 3).setFlipX(true);
    this.cups = (stage.who ? [-34, 34] : [0]).map((dx, i) => stage.image(stage.pix('cup' + i, cup(1, 0)), w * 0.7 + dx, h - 26, DEPTH.paper - 1, 2));
    if (stage.who) stage.say('I have got both cups. I have not got any hands left.', w * HERE, this.road - 62, 3.2);
  }

  private passenger({ scene, who, clothes, w }: DateStage): Image {
    const key = `date-pillion-${who}-${clothes!.top.slice(1)}`;
    const { top: shirt, bottom: pants, wrap, wrapColor } = clothes!;
    registerSprite(scene, key, pillionSheet({ shirt, pants, jacket: wrap === 'jacket' ? wrapColor : undefined, skin: APPEARANCE[who!].skin }));
    return scene.add.image(w * HERE, this.road + 34, key, overlayFrame(0)).setOrigin(this.bike.originX, this.bike.originY).setScale(3).setDepth(DEPTH.things + 0.1);
  }

  update(dt: number): void {
    const { rules, stage } = this;
    for (const event of rules.step(dt, this.gas(), this.brake())) this.happen(event);
    this.draw(dt);
    stage.audio.runEngine(rules.speed / 160, this.gas(), { loud: 0.5 });
    if (!rules.arrived) return;
    stage.end({ quality: rules.quality, words: rules.cold ? 'Cold tea, then' : rules.tea > 0.85 ? 'Not a drop' : rules.tea > 0.4 ? 'Most of a cup' : 'Two damp cups' });
  }

  private happen(event: ReturnType<Rules['step']>[number]): void {
    const { stage, bike, back } = this;
    if (event === 'splash') {
      stage.audio.cue('splash', { volume: 0.1 });
      stage.scene.cameras.main.shake(120, 0.004);
    }
    if (event === 'cow') stage.audio.cue('moo');
    if (event === 'cow') stage.say(WORDS.cow, stage.w * HERE, this.road - 62);
    if (event === 'clear') stage.shout('She has decided', 'good');
    if (event !== 'bump') return;
    stage.audio.cue('clank', { volume: 0.05 });
    stage.scene.tweens.add({ targets: [bike, back].filter(Boolean), y: this.road + 28, duration: 90, yoyo: true });
  }

  private screen(at: number): number { return this.stage.w * HERE + (at - this.rules.at) * SCALE; }

  private draw(dt: number): void {
    const { rules, pen, road, stage: { w, h } } = this;
    pen.clear().fillStyle(0x6f7f58).fillRect(0, road - 10, w, 14).fillStyle(0x4c4b54).fillRect(0, road + 2, w, h).fillStyle(0x8f8a80).fillRect(0, road + 2, w, 3);
    pen.fillStyle(0xe8e0c8, 0.8);
    for (let x = -((rules.at * SCALE) % 60); x < w; x += 60) pen.fillRect(Math.round(x), road + 46, 30, 3);
    for (const bump of rules.bumps) {
      const x = Math.round(this.screen(bump));
      if (x < -30 || x > w + 30) continue;
      for (let i = 0; i < 6; i++) pen.fillStyle(i % 2 ? 0x1f1c22 : 0xf0c04a).fillRect(x - 12 + i * 4, road + 20 - (i > 0 && i < 5 ? 3 : 0), 4, 10);
    }
    this.trees.forEach((tree, i) => {
      const span = 150 * this.trees.length;
      tree.setX(Math.round(((i * 150 - rules.at * SCALE * 0.6) % span + span) % span - 60));
    });
    const gone = rules.cowGone ? this.cow.y - 40 * dt : this.road + 18;
    this.cow.setPosition(Math.round(this.screen(rules.cow.at + 6)), gone).setFrame(rules.cowGone ? Math.floor(this.stage.clock * 5) % 2 : 0).setVisible(gone > road - 14);
    this.cups.forEach((_, i) => this.stage.pix('cup' + i, cup(Math.round(rules.tea * 24) / 24, Math.round(rules.slosh * (i ? 1 : 0.8) * 8) / 8)));
    const lean = rules.slosh * -4;
    for (const image of [this.bike, this.back]) image?.setAngle(lean);
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return {
      title: 'Do not spill', stats: [['Tea', `${Math.round(rules.tea * 100)}%`], ['Way', `${Math.min(100, Math.round(rules.at / LENGTH * 100))}%`]],
      hint: 'D or right to go, A or left to brake. Slow down early, and gently',
    };
  }
}
