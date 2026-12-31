import type Phaser from 'phaser';
import { PISTE, Run, type Bump } from '../rules/alps.ts';
import type { Pix } from '../../../art/pix.ts';
import { mixColor } from '../../../light.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';
import { local, painted, steering, type Image, type Steering } from './kit.ts';

const FOOT = 78;
const SAYS: Readonly<Record<Bump, string>> = { tree: 'The tree was here first.', drift: 'Soft. Cold. In my ear.', jump: 'AAAAAH.', flag: '' };

/** From the top, on one's stomach, past a child of five. */
export class Sledge implements Act {
  private readonly run = new Run(Math.random);
  private readonly snow: Phaser.GameObjects.Graphics;
  private readonly marks: Image[];
  private readonly rider: Image;
  private readonly shade: Image;
  private readonly child: Image;
  private readonly powder: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly firs: Image[];
  private readonly keys: Steering;
  private readonly brake: () => boolean;
  private readonly left: number;
  private greeted = false;

  constructor(private readonly stage: ActStage) {
    const { w, scene } = stage;
    this.left = Math.round((w - PISTE.w) / 2);
    this.snow = scene.add.graphics().setDepth(0);
    const pictures = { flag: painted(stage, 'gate', 52, 26, gate, 5), tree: painted(stage, 'fir', 30, 40, fir, 5), drift: painted(stage, 'drift', 28, 14, drift, 5), jump: painted(stage, 'jump', 40, 14, jump, 3) };
    this.marks = this.run.marks.map(({ kind }) => scene.add.image(0, 0, pictures[kind].texture.key).setOrigin(0.5, 1).setDepth(5));
    this.firs = Array.from({ length: 16 }, () => scene.add.image(0, 0, pictures.tree.texture.key).setOrigin(0.5, 1).setDepth(6));
    for (const each of Object.values(pictures)) each.setVisible(false);
    this.shade = scene.add.image(0, 0, 'shadow').setDepth(4).setDisplaySize(26, 9).setAlpha(0.6);
    this.rider = painted(stage, 'sledge', 26, 34, sledge, 20);
    this.child = local(stage, 'alps', 'kidSnow', 0, 0, 19, 3);
    this.powder = scene.add.particles(0, 0, 'abroad-alps', { frame: ['flake:0', 'flakeSmall:0'], speed: { min: 20, max: 80 }, angle: { min: 20, max: 160 }, lifespan: 420, alpha: { start: 1, end: 0 }, emitting: false }).setDepth(FRONT);
    this.keys = steering(stage);
    this.brake = stage.hold('S DOWN SPACE');
    stage.audio.bed('wind', 0.16);
    stage.say('Through the flags. Lean early. Do not think about the lake.', this.left - 60, 150, 3);
    this.draw();
  }

  update(dt: number): void {
    const { run, stage } = this;
    if (!run.over) {
      const met = run.step(dt, this.keys.x(), this.brake());
      if (met) this.meet(met);
      if (Math.random() < dt * run.speed * 0.22 && !run.air && !run.down) this.powder.emitParticleAt(this.rider.x, this.rider.y - 2, Math.abs(run.slide) > 70 ? 3 : 1);
      if (run.over) stage.end({ quality: run.quality, score: Math.round(run.quality * 100), words: run.falls ? 'Down. Mostly on the sledge' : 'Down, in one piece' });
    }
    this.draw();
  }

  private meet(met: Bump): void {
    const { stage, rider } = this;
    stage.audio.cue(met === 'flag' ? 'pop' : met === 'jump' ? 'whoosh' : 'bounce', { volume: 0.1 });
    if (met === 'flag') return stage.shout(`${this.run.flags} of ${this.run.gates}`, 'good');
    stage.say(SAYS[met], rider.x, rider.y - 50, 1.4);
    if (met === 'jump') return;
    this.powder.emitParticleAt(rider.x, rider.y, 40);
    stage.scene.cameras.main.shake(180, 0.007);
  }

  private onScreen(at: number): number {
    return Math.round(FOOT + 6 + (at - this.run.at));
  }

  private draw(): void {
    const { run, left, rider, shade, stage: { h, clock } } = this;
    this.paint();
    for (const [i, mark] of run.marks.entries()) {
      const y = this.onScreen(mark.at);
      this.marks[i].setVisible(y > -10 && y < h + 40).setPosition(Math.round(left + mark.x), y).setAlpha(mark.kind === 'flag' && mark.hit ? 0.45 : 1);
    }
    for (const [i, tree] of this.firs.entries()) {
      const y = ((i * 41 - run.at) % (h + 60) + h + 60) % (h + 60);
      tree.setPosition(i % 2 ? left - 16 - i * 37 % 60 : left + PISTE.w + 16 + i * 29 % 60, y).setDepth(6 + y / 1000);
    }
    const lift = run.air ? Math.sin(run.air / 0.75 * Math.PI) * 22 : 0;
    shade.setPosition(Math.round(left + run.x), FOOT);
    rider.setPosition(Math.round(left + run.x), Math.round(FOOT + 4 - lift)).setAngle(run.down > 0 ? (clock * 700) % 360 : -run.slide * 0.22);
    // The child overtakes, says good day, and is gone
    const ahead = 40 + (run.time - 12) * 34;
    this.child.setVisible(run.time > 11 && ahead < h).setPosition(left + PISTE.w * 0.82, Math.round(FOOT - 60 + ahead)).setFrame('kidSnow:12');
    if (this.greeted || run.time < 12.4) return;
    this.greeted = true;
    this.stage.say('Grüezi.', this.child.x, this.child.y - 26, 1.6);
  }

  private paint(): void {
    const { snow, left, run, stage: { w, h, dark } } = this;
    const tone = (color: number): number => mixColor(color, 0x26386a, dark * 0.62);
    snow.clear().fillStyle(tone(0xdfeaf4), 1).fillRect(0, 0, w, h).fillStyle(tone(0xf6fafd), 1).fillRect(left, 0, PISTE.w, h);
    for (let i = 0; i < 26; i++) {
      const y = ((i * 37 - run.at) % (h + 20) + h + 20) % (h + 20) - 10;
      snow.fillStyle(tone(i % 2 ? 0xd4e2ee : 0xe6eff6), 1).fillRect(left + (i * 71) % (PISTE.w - 40), y, 20 + i * 13 % 40, 2);
    }
    snow.fillStyle(tone(0xb4c8dc), 1);
    for (const x of [-4, 4]) snow.fillRect(Math.round(left + run.x + x), 0, 1, run.air ? 0 : FOOT - 6);
  }

  view(): ReturnType<Act['view']> {
    const { flags, gates, speed, at, falls } = this.run;
    return { title: 'The long run', stats: [['Flags', `${flags} of ${gates}`], ['Speed', `${Math.round(speed * 0.4)} km/h`], ['Falls', String(falls)], ['To the bottom', `${Math.max(0, Math.round((PISTE.long - at) / 4))} m`]], hint: 'Left and right: lean · Down: feet in the snow' };
  }
}

type Paint = (p: Pix) => void;
const gate: Paint = (p) => {
  for (const x of [2, 47]) {
    p.rect(x, 0, 2, 26, '#5a6068');
    p.rect(x + (x < 9 ? 2 : -9), 2, 9, 7, '#d8342c');
    p.rect(x + (x < 9 ? 2 : -9), 2, 9, 2, '#ff7a6a');
  }
};
const fir: Paint = (p) => {
  p.rect(13, 32, 4, 8, '#5a3f2c');
  for (let i = 0; i < 4; i++) for (let y = 0; y < 10; y++) p.rect(15 - (3 + i * 2.4) * y / 9 - 1, i * 8 + y, (3 + i * 2.4) * y / 4.5 + 2, 1, y < 3 ? '#f4fafd' : y % 2 ? '#2f5a48' : '#3f7058');
};
const drift: Paint = (p) => { p.oval(14, 12, 13, 8, '#c4d6e8'); p.oval(13, 11, 11, 7, '#ffffff'); };
const jump: Paint = (p) => { for (let y = 0; y < 12; y++) p.rect(2 + y / 3, y, 36 - y / 1.5, 1, y < 3 ? '#8fb0d0' : '#ffffff'); };
/** Seen from behind and above, going away from whoever is watching. */
const sledge: Paint = (p) => {
  for (const x of [5, 19]) p.rect(x, 6, 2, 26, '#8a5a34');
  for (let y = 10; y < 30; y += 4) p.rect(4, y, 18, 3, '#d8342c');
  p.box(7, 9, 12, 14, '#3f7fc0', '#7ab4e8', '#26507a');
  p.oval(13, 25, 4, 4, '#b07a52');
  p.rect(9, 21, 8, 4, '#211b1a');
  p.rect(9, 3, 3, 8, '#3a4a6a');
  p.rect(14, 3, 3, 8, '#3a4a6a');
};
