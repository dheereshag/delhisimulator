import type Phaser from 'phaser';
import { chance } from '../../../art/gali/masonry.ts';
import { INK } from '../../../art/landmarks/kit.ts';
import { Pix } from '../../../art/pix.ts';
import { mixColor } from '../../../light.ts';
import { DRAWS, Outline, PAPER, skyline, VIEWS } from '../rules/outline.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';

const EDGE = 12;
const hex = (color: number): string => '#' + color.toString(16).padStart(6, '0');
const HELP = ['The fort is not going anywhere.', 'A line is only a walk.', 'Look up more. Look down less.'];

/** The paper as it is now. Once the line is there, colour runs up to it from below. */
function sheet({ line, view }: Outline, wash: number): Pix {
  const p = new Pix(PAPER.w + EDGE * 2, PAPER.h + EDGE * 2);
  p.rect(0, 0, p.w, p.h, '#fbf6ea');
  p.specks(0, 0, p.w, p.h, ['#efe6cf', '#ffffff'], 500, 3);
  for (let x = 0; x < PAPER.w; x += 4) p.rect(EDGE + x, EDGE + Math.round(skyline(x, view)), 2, 2, '#a0978a');
  for (const [x, y] of line.entries()) {
    if (x < wash) colour(p, x, y);
    p.rect(EDGE + x, EDGE + y, 1, 2, '#3a3440');
    if (x && Math.abs(line[x - 1] - y) > 1) p.line(EDGE + x, EDGE + line[x - 1], EDGE + x, EDGE + y, '#3a3440');
  }
  return p;
}

/** One column of sky, one of fort and one of lake, each with the brush still in it. */
function colour(p: Pix, x: number, y: number): void {
  const shore = 84;
  for (let j = 0; j < PAPER.h; j++) {
    const wet = (chance(x >> 3, j >> 2, 5) - 0.5) * 0.16;
    const [from, to, share, strength] = j < y ? [0x9cc4d8, 0xffd9a8, j / y, 0.62] : j < shore ? [0xd8a878, 0x9a6a4a, (j - y) / Math.max(1, shore - y), 0.8] : [0x6fa8b0, 0x3f7a8a, (j - shore) / (PAPER.h - shore), 0.7];
    p.dot(EDGE + x, EDGE + j, hex(mixColor(from, to, Math.max(0, Math.min(1, share)))), strength + wet);
  }
  if (y < shore - 18 && x % 17 > 6 && x % 17 < 11) p.rect(EDGE + x, EDGE + Math.max(y + 8, shore - 20), 1, 10, '#5a3a30', 0.55);
}

const pencil = (): Pix => {
  const p = new Pix(26, 26);
  for (let i = 0; i < 20; i++) p.rect(4 + i, 20 - i, 3, 3, i < 3 ? '#e8c89a' : i > 16 ? '#e07a9a' : i % 2 ? '#d8a13f' : '#e8b54a');
  p.rect(3, 22, 2, 2, INK);
  return p;
};

/** Farida’s paper, his line, and a fort that keeps very still. */
export class Sketch implements Act {
  private readonly outline: Outline;
  private readonly paper: Phaser.GameObjects.Image;
  private readonly pencil: Phaser.GameObjects.Image;
  private readonly up: () => boolean;
  private readonly down: () => boolean;
  private wash = 0;
  private drawn = -1;
  private helped = 0;

  constructor(private readonly stage: ActStage) {
    const { scene, w, h } = stage;
    this.outline = new Outline(stage.state.day % VIEWS.length);
    stage.scenery({ x: 690 - w / 2, y: 26, scale: 1, without: ['easel', 'bench', 'bin'] });
    const top = h - PAPER.h - EDGE * 2 - 34;
    scene.add.graphics().setDepth(FRONT - 2).fillStyle(0x6a4a30, 1).fillRect(w / 2 - PAPER.w / 2 - EDGE - 5, top - 5, PAPER.w + EDGE * 2 + 10, PAPER.h + EDGE * 2 + 10).fillStyle(0x9a7048, 1).fillRect(w / 2 - PAPER.w / 2 - EDGE - 5, top - 5, PAPER.w + EDGE * 2 + 10, 2);
    this.paper = scene.add.image(Math.round(w / 2 - PAPER.w / 2 - EDGE), top, stage.picture('sheet', sheet(this.outline, 0))).setOrigin(0).setDepth(FRONT);
    this.pencil = scene.add.image(0, 0, stage.picture('pencil', pencil())).setOrigin(0.12, 0.92).setDepth(FRONT + 2);
    this.up = stage.hold('W UP');
    this.down = stage.hold('S DOWN');
    stage.audio.bed('birds', 0.09);
    stage.say('The hand goes along. You only say how high.', w / 2, top - 10, 3);
  }

  update(dt: number): void {
    const { outline, stage } = this;
    const done = outline.step(dt, Number(this.down()) - Number(this.up()));
    if (done) stage.end({ quality: outline.quality, score: Math.round(outline.quality * 100), words: outline.quality > 0.75 ? 'That is a fort' : outline.quality > 0.4 ? 'Almost a fort' : 'A mountain, perhaps' });
    if (outline.over) this.wash = Math.min(PAPER.w, this.wash + dt * 190);
    const now = outline.line.length + Math.floor(this.wash);
    if (now !== this.drawn) {
      this.drawn = now;
      stage.picture('sheet', sheet(outline, this.wash));
      if (now % 16 === 0 && !outline.over) stage.audio.cue('tick', { volume: 0.025, rate: 0.7 });
    }
    if (!outline.over && outline.x > (this.helped + 1) * PAPER.w / 4) stage.say(HELP[this.helped++ % HELP.length], stage.w / 2, this.paper.y - 8, 1.8);
    this.pencil.setVisible(!outline.over).setPosition(this.paper.x + EDGE + Math.round(outline.x), this.paper.y + EDGE + Math.round(outline.y) + 1);
  }

  view(): ReturnType<Act['view']> {
    const { x } = this.outline;
    return { title: 'The fort, by Aman', stats: [['Paper left', `${Math.round((1 - x / PAPER.w) * DRAWS)} s`]], hint: 'Up and down: follow the dotted line with the pencil' };
  }
}
