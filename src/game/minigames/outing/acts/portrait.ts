import type Phaser from 'phaser';
import { family, RELATIONS } from '../../../art/trips/family.ts';
import { toySprites } from '../../../art/trips/toys.ts';
import { registerSprite } from '../../../textures.ts';
import { Faces, FAMILY, FILM, RUNNER, type Mood } from '../rules/faces.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
const LOOKS: Readonly<Record<Exclude<Mood, 'gone'>, number>> = { look: 0, away: 1, blink: 2 };
const APART = 46;
const VERDICTS = ['Nobody. A very good picture of the lawn.', 'One of five. She is delighted.', 'Two. The two who are not speaking.', 'Three. That is a majority.', 'Four! Who was it? It was him. It is always him.', 'Five. Nobody move. Five.'];
const DOG = ['There is a dog!', 'He is chasing the dog.', 'The dog is chasing him.'];

/** Three pictures. Five people. One dog, outside the frame. */
export class Portrait implements Act {
  private readonly faces = new Faces(Math.random);
  private readonly people: Image[];
  private readonly duck: Image;
  private readonly frame: Phaser.GameObjects.Graphics;
  private readonly base: number;
  private prints = 0;
  private gone = false;

  constructor(private readonly stage: ActStage) {
    const { scene, w, h } = stage;
    this.base = h - 34;
    stage.scenery({ x: 526 - w / 4, y: 78, scale: 2, without: ['bench', 'chain', 'studio', 'bin', 'lamp'] });
    for (const [key, sprite] of Object.entries({ ...family, duck: toySprites.duck })) registerSprite(scene, 'outing-' + key, sprite);
    this.people = RELATIONS.map((name, i) => scene.add.image(w / 2 + (i - 2) * APART, this.base + (i > 2 ? 6 : 0), 'outing-family-' + name, 1).setOrigin(0.5, 1).setDepth(FRONT - 5 + (i > 2 ? 1 : 0) + i / 10));
    this.duck = scene.add.image(w / 2 + 134, h - 40, 'outing-duck', 0).setOrigin(0.5, 1).setDepth(FRONT + 5);
    this.frame = scene.add.graphics().setDepth(FRONT + 4);
    stage.press('SPACE ENTER', () => this.shoot());
    stage.press('E', () => this.squeak());
    stage.audio.bed('crowd', 0.06);
    stage.say('One with the arch! With the whole arch! And with all of us! And hurry, she has to sit down.', w / 2 - 90, 96, 3.6);
  }

  private squeak(): void {
    const { stage, duck } = this;
    if (!this.faces.squeak()) return;
    stage.audio.cue('pop', { volume: 0.2, rate: 1.9 });
    stage.scene.tweens.add({ targets: duck, y: duck.y - 9, duration: 90, yoyo: true, onStart: () => duck.setFrame(1), onComplete: () => duck.setFrame(0) });
  }

  private shoot(): void {
    const { stage } = this;
    const good = this.faces.shoot();
    if (good === null) return;
    stage.audio.cue('tick', { volume: 0.3, rate: 0.8 });
    stage.scene.cameras.main.flash(160, 255, 250, 235);
    stage.shout(`${good} of ${FAMILY}`, good === FAMILY ? 'gold' : good > 2 ? 'good' : 'bad');
    stage.say(VERDICTS[good], stage.w / 2, 100, 2);
    this.print();
    if (this.faces.over) this.close();
  }

  /** What is on it now stays on it. That is what a photograph is. */
  private print(): void {
    const { scene } = this.stage;
    const at = { x: 12, y: 54 + this.prints++ * 48, scale: 0.34 };
    scene.add.graphics().setDepth(FRONT + 6).fillStyle(0xfff8e7, 1).fillRect(at.x, at.y, 92, 42).fillStyle(0x7fae6a, 1).fillRect(at.x + 3, at.y + 3, 86, 32);
    for (const image of this.people) if (image.visible) scene.add.image(at.x + 46 + (image.x - this.stage.w / 2) * at.scale, at.y + 35, image.texture.key, image.frame.name).setOrigin(0.5, 1).setScale(at.scale).setDepth(FRONT + 7 + image.depth / 1000);
  }

  private close(): void {
    const { faces } = this;
    this.stage.end({ quality: faces.quality, score: faces.best, words: faces.best === FAMILY ? 'All five, with eyes' : `${faces.best} of ${FAMILY} looking` });
  }

  update(dt: number): void {
    const { faces, stage, people } = this;
    if (faces.step(dt)) this.close();
    for (const [i, { mood }] of faces.faces.entries()) {
      const away = mood === 'gone';
      const image = people[i];
      const home = stage.w / 2 + (i - 2) * APART;
      const to = away ? stage.w + 60 : home;
      image.x += Math.sign(to - image.x) * Math.min(Math.abs(to - image.x), 260 * dt);
      image.setVisible(image.x < stage.w + 50).setFrame(away ? 1 : LOOKS[mood]);
      image.setY(this.base + (i > 2 ? 6 : 0) + (Math.abs(to - image.x) > 1 ? -Math.floor(stage.clock * 9) % 2 * 3 : 0));
    }
    const gone = faces.faces[RUNNER].mood === 'gone';
    if (gone && !this.gone) stage.say(DOG[Math.floor(stage.clock) % DOG.length], people[RUNNER].x, this.base - 66, 1.6);
    this.gone = gone;
    this.duck.setAlpha(faces.rest > 0 ? 0.45 : 1);
    this.viewfinder();
  }

  private viewfinder(): void {
    const { frame, stage: { w, h, clock } } = this;
    const [x, y, wide, tall] = [w / 2 - 124, 44, 248, h - 44 - 32];
    frame.clear().fillStyle(0xffffff, 0.9);
    for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + wide, y, -1, 1], [x, y + tall, 1, -1], [x + wide, y + tall, -1, -1]] as const) {
      frame.fillRect(dx > 0 ? cx : cx - 14, dy > 0 ? cy : cy - 2, 14, 2).fillRect(dx > 0 ? cx : cx - 2, dy > 0 ? cy : cy - 14, 2, 14);
    }
    if (Math.floor(clock * 2) % 2) frame.fillStyle(0xe8482f, 1).fillRect(x + wide - 12, y + 7, 5, 5);
  }

  view(): ReturnType<Act['view']> {
    const { faces } = this;
    return { title: 'A family of five', stats: [['Pictures', String(FILM - faces.shots.length)], ['Best', `${faces.best} of ${FAMILY}`], ['Seconds', String(Math.ceil(faces.left))]], hint: 'E: squeak the duck · Space: take the picture when they all look' };
  }
}
