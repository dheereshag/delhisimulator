import type Phaser from 'phaser';
import { castKey } from '../../../art/gig/cast.ts';
import { GAP, LENGTH, Procession as Rules } from '../rules/procession.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
const BITES = ['The horse has opinions about brass.', 'That was my trombone!', 'He has bitten the tuba. It improved it.'];

/** A horse, a brass band, and a lane that has been closed for the evening. */
export class Procession implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly go: () => boolean;
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly horse: Image;
  private readonly rider: Image;
  private readonly band: Image[];
  private readonly road: number;

  constructor(private readonly stage: DateStage) {
    const { w, h } = stage;
    stage.bare();
    this.road = h - 50;
    this.go = stage.hold('D RIGHT E SPACE');
    this.pen = stage.pen(DEPTH.far);
    this.rider = stage.little(stage.his, 0, 0, 9, DEPTH.things);
    this.horse = stage.image('date-horse', w * 0.26, this.road + 10, DEPTH.things + 1, 2);
    this.band = Array.from({ length: 6 }, (_, i) => stage.little(castKey(i % 3 === 2 ? 'uncle' : 'musician'), 0, this.road + (i % 2 ? 16 : 0), 9, DEPTH.things + 2 + i % 2));
    stage.audio.bed('crowd', 0.08);
  }

  update(dt: number): void {
    const { rules, stage } = this;
    const event = rules.step(dt, this.go());
    if (event === 'bite') {
      stage.audio.cue('groan', { volume: 0.09 });
      stage.say(BITES[rules.bites % BITES.length], this.band[0].x, this.road - 60, 2);
    }
    if (event === 'stop') stage.shout('They dance', 'info');
    if (event === 'go') stage.audio.cue('dhol', { volume: 0.14 });
    this.draw();
    if (rules.over) stage.end({ quality: rules.quality, words: rules.quality > 0.75 ? 'Like a king' : rules.quality > 0.4 ? 'You are here, and so is the horse' : 'The horse arrived. So did you, later' });
  }

  private draw(): void {
    const { rules, horse, rider, band, road, stage: { w, clock } } = this;
    const trot = Math.floor(rules.at / 5) % 4;
    horse.setFrame(rules.speed > 4 ? trot : 0);
    const bob = rules.speed > 4 ? trot % 2 * 2 : 0;
    rider.setPosition(horse.x - 2, road - 40 - bob);
    band.forEach((one, i) => {
      const hop = rules.marching ? Math.floor(clock * 6 + i) % 2 : Math.abs(Math.sin(clock * 7 + i)) * 7;
      one.setX(Math.round(horse.x + 74 + rules.gap * 2 + Math.floor(i / 2) * 42 + i % 2 * 12)).setY(road + (i % 2 ? 16 : 0) - hop).setFrame(rules.marching ? 9 + Math.floor(clock * 6 + i) % 3 : Math.floor(clock * 4 + i) % 2 ? 6 : 9);
    });
    this.lane(w);
  }

  private lane(w: number): void {
    const { pen, rules, road, horse, stage: { h, clock } } = this;
    pen.clear().fillStyle(0x231f3d).fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) this.house(Math.round(((i * 88 - rules.at) % 792 + 792) % 792 - 90), i);
    pen.fillStyle(0x5a4a4e).fillRect(0, road - 34, w, h).fillStyle(0x8a7470).fillRect(0, road - 34, w, 3);
    for (let i = 0; i < 14; i++) {
      const x = Math.round(((i * 48 - rules.at * 2) % 672 + 672) % 672 - 40);
      pen.fillStyle(0x3a2a2a).fillRect(x, road - 110, 3, 78).fillStyle(0xffd98a, 0.24).fillCircle(x + 1, road - 112, 15).fillStyle([0xffd86a, 0xff8a5a, 0x8fe0cf][(i + Math.floor(clock * 3)) % 3]).fillRect(x - 3, road - 116, 9, 9);
    }
    const nose = horse.x + 74;
    pen.fillStyle(0x7fe08a, rules.gap >= GAP.near && rules.gap <= GAP.far ? 0.5 : 0.2).fillRect(nose + GAP.near * 2, road + 20, (GAP.far - GAP.near) * 2, 5);
  }

  /** A front with people at the windows, who have been waiting for this since four. */
  private house(x: number, i: number): void {
    const { pen, road } = this;
    const tall = 90 + (i * 37) % 60;
    pen.fillStyle([0x4a3a5c, 0x5a3f52, 0x3f4566][i % 3]).fillRect(x, road - 34 - tall, 84, tall).fillStyle(0x1d1a30).fillRect(x, road - 34 - tall, 84, 3);
    for (let n = 0; n < 6; n++) {
      const [wx, wy] = [x + 10 + n % 3 * 25, road - 20 - tall + Math.floor(n / 3) * 34];
      pen.fillStyle((n + i) % 4 ? 0xf0c878 : 0x2f2a48).fillRect(wx, wy, 14, 18);
      if ((n + i) % 3 === 1) pen.fillStyle(0x2a1c2c).fillRect(wx + 4, wy + 7, 6, 11).fillCircle(wx + 7, wy + 6, 3);
    }
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return {
      title: 'Behind the band', stats: [['Way', `${Math.min(100, Math.round(rules.band / LENGTH * 100))}%`], ['Bitten', String(rules.bites)]],
      hint: 'Hold D or right to walk on. Keep the last man on the green carpet',
    };
  }
}
