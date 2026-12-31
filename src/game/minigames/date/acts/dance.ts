import type Phaser from 'phaser';
import { castKey } from '../../../art/gig/cast.ts';
import { littleKey } from '../../../art/dating/little.ts';
import { Steps, type Step, type StepEvent } from '../../outing/rules/steps.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

type Dancer = { image: Phaser.GameObjects.Image; x: number; y: number };
/** Which way each step faces, where it takes the body, and the arrow on its tile. */
const MOVES: Readonly<Record<Step, { dir: number; dx: number; dy: number; turn: number; color: number }>> = {
  left: { dir: 2, dx: -9, dy: 0, turn: 2, color: 0xe8602f }, right: { dir: 3, dx: 9, dy: 0, turn: 0, color: 0x2f9a8a },
  up: { dir: 1, dx: 0, dy: -9, turn: 3, color: 0xe0a020 }, down: { dir: 0, dx: 0, dy: 8, turn: 1, color: 0xc83f7a },
};
const KEYS: Readonly<Record<Step, string>> = { left: 'A LEFT', right: 'D RIGHT', up: 'W UP', down: 'S DOWN' };
const GOOD = ['There you are.', 'Your feet are listening to me. Finally.', 'Faster. He has seen us, the drummer.'];
const LOST = ['My left. ...The other my left.', 'Do not look at your shoes. They do not know either.'];
const CROWD = [['uncle', -180, -26], ['aunty', -140, -38], ['mother', 140, -38], ['sahil', 180, -26]] as const;

/** She dances four beats of it, and he answers. The aunties keep the score. */
export class Dance implements Act {
  private readonly steps = new Steps(Math.random);
  private readonly me: Dancer;
  private readonly her: Dancer;
  private readonly crowd: Dancer[];
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly floor: number;
  private beat = -9;

  constructor(private readonly stage: DateStage) {
    const { w, h, who, clothes } = stage;
    stage.bare();
    this.floor = h - 84;
    this.paintFloor();
    const add = (key: string, dx: number, dy: number): Dancer => ({ image: stage.little(key, w / 2 + dx, this.floor + dy, 0, DEPTH.things + dy / 100), x: w / 2 + dx, y: this.floor + dy });
    this.crowd = CROWD.map(([id, dx, dy]) => add(castKey(id), dx, dy));
    add(castKey('musician'), 0, -44);
    stage.image('date-drum', w / 2, this.floor - 46, DEPTH.things, 1.5);
    this.her = add(who ? littleKey(who, clothes!) : castKey('girl'), 40, 0);
    this.me = add(stage.his, -40, 4);
    for (const { image } of [this.her, this.me]) image.setScale(3);
    this.pen = stage.pen(DEPTH.paper - 1);
    for (const step of Object.keys(KEYS) as Step[]) stage.press(KEYS[step], () => this.dance(step));
    stage.audio.bed('crowd', 0.06);
  }

  private paintFloor(): void {
    const { stage: { w, h }, floor } = this;
    const pen = this.stage.pen(DEPTH.far);
    pen.fillStyle(0x7a2438).fillRect(0, floor - 60, w, h).fillStyle(0xf0c04a, 0.8).fillRect(0, floor - 60, w, 2);
    for (const [r, color] of [[150, 0x8f2f46], [118, 0xa83f50], [84, 0x8f2f46], [52, 0xc8604a]] as const) pen.fillStyle(color).fillEllipse(w / 2, floor - 6, r * 2, r * 0.62);
    for (let i = 0; i < 24; i++) pen.fillStyle(i % 2 ? 0xf0c04a : 0xf3e6c8).fillRect(Math.round(w / 2 + Math.cos(i / 24 * Math.PI * 2) * 134) - 2, Math.round(floor - 6 + Math.sin(i / 24 * Math.PI * 2) * 41) - 2, 4, 3);
  }

  /** A hop to one side and back, facing the way it goes. */
  private hop({ image, x, y }: Dancer, step: Step, far = 2): void {
    const { dir, dx, dy } = MOVES[step];
    const { tweens } = this.stage.scene;
    tweens.killTweensOf(image);
    image.setPosition(x, y).setFrame(dir * 3 + 1);
    tweens.add({ targets: image, x: x + dx * far, y: y + dy * far - 7, duration: 110, yoyo: true, ease: 'Quad.easeOut', onComplete: () => image.setFrame(0) });
  }

  private dance(step: Step): void {
    const { stage, me } = this;
    const good = this.steps.dance(step);
    this.hop(me, step);
    stage.audio.cue(good ? 'dhol' : 'tap', { volume: good ? 0.18 : 0.07, rate: good ? 1 + MOVES[step].turn * 0.08 : 0.8 });
    if (good) for (const one of this.crowd) this.hop(one, 'up', 0.4);
    if (good !== null) stage.shout(good ? 'Yes' : 'Other foot', good ? 'gold' : 'bad');
  }

  update(dt: number): void {
    const { stage, steps } = this;
    for (const event of steps.step(dt)) this.happen(event);
    const beat = Math.floor(steps.now);
    if (beat !== this.beat && !steps.over) {
      this.beat = beat;
      if (steps.phase === 'answer' || beat < 0) stage.audio.cue('tap', { volume: 0.07, rate: beat < 0 ? 1.4 : 1 });
    }
    this.tiles();
  }

  private happen({ type, index }: StepEvent): void {
    const { stage, steps, her } = this;
    if (type === 'show') {
      this.hop(her, steps.figure[index]);
      stage.audio.cue('dhol', { volume: 0.13, rate: 1 + MOVES[steps.figure[index]].turn * 0.08 });
    } else if (type === 'turn') stage.shout('Now you', 'info');
    else if (type === 'missed') stage.say(LOST[steps.asked % 2], her.x + 20, her.y - 76, 1.4);
    else if (steps.over) stage.end({ quality: steps.quality, words: steps.quality > 0.75 ? 'Nobody sits down' : steps.quality > 0.4 ? 'Two left feet, in time' : 'Brave' });
    else if (steps.right > steps.asked * 0.6) stage.say(GOOD[index % 3], her.x + 20, her.y - 76, 1.8);
  }

  /** The figure as tiles: hers one by one, then his to fill. */
  private tiles(): void {
    const { pen, steps, stage: { w, h } } = this;
    pen.clear();
    if (steps.over) return;
    const left = w / 2 - steps.figure.length * 15;
    const showing = steps.phase === 'show';
    pen.fillStyle(0x2a1020, 0.8).fillRect(left - 4, h - 62, steps.figure.length * 30 + 6, 32);
    steps.figure.forEach((step, i) => {
      const given = steps.given[i];
      const shown = showing ? steps.now >= i : given !== null;
      pen.fillStyle(!shown ? 0x5a3448 : showing || given ? MOVES[step].color : 0x77707a).fillRect(left + i * 30, h - 58, 26, 24);
      if (shown) this.arrow(left + i * 30 + 13, h - 46, MOVES[step].turn);
      if (Math.floor(steps.now + (showing ? 0 : 0.5)) === i) pen.lineStyle(2, 0xffffff).strokeRect(left + i * 30 - 1, h - 59, 28, 26);
    });
  }

  private arrow(x: number, y: number, turn: number): void {
    const [cos, sin] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
    const at = (a: number, b: number): [number, number] => [x + a * cos - b * sin, y + a * sin + b * cos];
    this.pen.fillStyle(0xffffff).fillTriangle(...at(8, 0), ...at(0, -7), ...at(0, 7)).lineStyle(4, 0xffffff).lineBetween(...at(-7, 0), ...at(1, 0));
  }

  view(): ReturnType<Act['view']> {
    const { round, right, asked, phase } = this.steps;
    return { title: 'She leads', stats: [['Song', `${Math.min(5, round + 1)} of 5`], ['Steps', `${right} of ${asked}`]], hint: phase === 'show' ? 'Watch her feet' : 'The same steps with the arrow keys, on the drum' };
  }
}
