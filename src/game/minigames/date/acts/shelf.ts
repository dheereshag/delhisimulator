import type Phaser from 'phaser';
import { spine, spineKey } from '../../../art/dating/props.ts';
import { registerSprite } from '../../../textures.ts';
import { ACROSS, ROWS, Shelf as Rules, WANTED } from '../rules/shelf.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
const [STEP, TALL] = [27, 37];
const WRONG = ['That one is about income tax.', 'Four hundred pages on drains.', 'It is signed. By somebody called Bunty.', 'Half of it is missing. The other half is not worth it.'];

/** Thirty-two books, no two alike, and somebody trying to remember one. */
export class Shelf implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly images: Image[];
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly left: number;
  private readonly top: number;

  constructor(private readonly stage: DateStage) {
    const { w, h, scene } = stage;
    stage.bare();
    this.left = Math.round(w / 2 - ACROSS * STEP / 2);
    this.top = Math.round(h / 2 - ROWS * TALL / 2 + 14);
    this.shelves();
    this.images = this.rules.books.map((book, i) => {
      registerSprite(scene, spineKey(book!), spine(book!));
      return stage.image(spineKey(book!), this.x(i % ACROSS), this.y(Math.floor(i / ACROSS)), DEPTH.things + 1, 1);
    });
    this.pen = stage.pen(DEPTH.things + 2);
    for (const [keys, x, y] of [['A LEFT', -1, 0], ['D RIGHT', 1, 0], ['W UP', 0, -1], ['S DOWN', 0, 1]] as const) stage.press(keys, () => { this.rules.move(x, y); stage.audio.cue('tick', { volume: 0.04 }); });
    stage.press('E SPACE ENTER', () => this.take());
  }

  private x(column: number): number { return this.left + column * STEP + STEP / 2; }
  private y(row: number): number { return this.top + row * TALL + 33; }

  private shelves(): void {
    const { left, top, stage } = this;
    const pen = stage.pen(DEPTH.things);
    pen.fillStyle(0x140c10, 0.55).fillRect(0, 0, stage.w, stage.h);
    pen.fillStyle(0x4a2f22).fillRect(left - 10, top - 8, ACROSS * STEP + 20, ROWS * TALL + 14).fillStyle(0x2a1a16).fillRect(left - 4, top - 2, ACROSS * STEP + 8, ROWS * TALL + 2);
    for (let row = 0; row < ROWS; row++) pen.fillStyle(0x7a5238).fillRect(left - 4, this.y(row), ACROSS * STEP + 8, 4).fillStyle(0xa57850).fillRect(left - 4, this.y(row), ACROSS * STEP + 8, 1);
  }

  private take(): void {
    const { rules, stage } = this;
    const image = this.images[rules.at.y * ACROSS + rules.at.x];
    const good = rules.take();
    if (good === null) return;
    stage.audio.cue(good ? 'coin' : 'whoosh', { volume: 0.08 });
    stage.scene.tweens.add({ targets: image, y: image.y - (good ? 60 : 10), alpha: 0, scale: good ? 3 : 1, duration: 420, onComplete: () => image.setVisible(false) });
    if (good) stage.shout('That one', 'gold');
    else stage.say(WRONG[rules.wrong % WRONG.length], image.x, image.y - 30, 1.8);
  }

  update(dt: number): void {
    const { rules, pen, stage } = this;
    if (rules.step(dt) === 'clue') stage.audio.cue('pop', { volume: 0.05, rate: 1.1 });
    const [x, y] = [this.x(rules.at.x), this.y(rules.at.y)];
    pen.clear().lineStyle(2, 0xfff3c8).strokeRect(x - 13, y - 34, 26, 35);
    if (rules.over) stage.end({ quality: rules.quality, words: rules.found === WANTED ? 'All three' : `${rules.found} of ${WANTED}` });
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return {
      title: 'Find the book', stats: [['Found', `${rules.found} of ${WANTED}`], ['Closing in', `${Math.ceil(rules.left)} s`]],
      hint: rules.clues.length ? rules.clues.join('. ') + '.' : 'Arrow keys to look, E to take it out',
    };
  }
}
