import type Phaser from 'phaser';
import { Steps, type Step, type StepEvent } from '../rules/steps.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
/** Which way each step faces, in the order of everybody’s frames, and where it takes the body. */
const MOVES: Readonly<Record<Step, { dir: number; dx: number; dy: number; turn: number; color: number }>> = {
  left: { dir: 2, dx: -7, dy: 0, turn: 2, color: 0xe8602f }, right: { dir: 3, dx: 7, dy: 0, turn: 0, color: 0x2f9a8a },
  up: { dir: 1, dx: 0, dy: -7, turn: 3, color: 0xf0b030 }, down: { dir: 0, dx: 0, dy: 6, turn: 1, color: 0xc83f7a },
};
const TROUPE = [['dancer-red', -96, 0], ['dancer-green', -52, -10], ['dancer-blue', 52, -10], ['meera', 96, 0]] as const;
const KEYS: Readonly<Record<Step, string>> = { left: 'A LEFT', right: 'D RIGHT', up: 'W UP', down: 'S DOWN' };
const OFF = ['That was the next one.', 'My left. Your left. Whose left?', 'The skirt was faster than me.'];
const ON = ['Now with the hands!', 'You see? The feet knew.', 'Again! Faster!'];

/** Meera’s troupe shows it once. After that there is a gap in the circle, and he is standing in it. */
export class Dance implements Act {
  private readonly steps = new Steps(Math.random);
  private readonly troupe: { image: Image; x: number; y: number }[];
  private readonly me: { image: Image; x: number; y: number };
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly floor: number;
  private readonly petals: Phaser.GameObjects.Particles.ParticleEmitter;
  private beat = -9;

  constructor(private readonly stage: ActStage) {
    const { scene, w, h } = stage;
    this.floor = h - 76;
    stage.scenery({ x: 534 - w / 4, y: 236 - this.floor / 2, scale: 2, without: ['mat', 'bench', 'bin'] });
    this.troupe = TROUPE.map(([look, dx, dy]) => ({ image: stage.image('trips-dillihaat', w / 2 + dx, this.floor + dy, FRONT - 8 + dy / 100, look + ':0').setScale(2).setName(look), x: w / 2 + dx, y: this.floor + dy }));
    stage.image('trips-dillihaat', w / 2 - 158, this.floor - 12, FRONT - 9, 'drummer:13').setScale(2);
    this.me = { image: stage.me(w / 2, this.floor + 12, FRONT - 7).setScale(2), x: w / 2, y: this.floor + 12 };
    this.pen = scene.add.graphics().setDepth(FRONT);
    this.petals = scene.add.particles(0, 0, 'glow', { speed: { min: 20, max: 80 }, lifespan: 600, scale: { start: 0.07, end: 0 }, tint: [0xffb02f, 0xff6f9a, 0xffe28a], blendMode: 'ADD', emitting: false }).setDepth(FRONT + 1);
    for (const step of Object.keys(KEYS) as Step[]) stage.press(KEYS[step], () => this.dance(step));
    stage.audio.bed('crowd', 0.05);
    stage.say('We dance it. Then you dance it. Nobody has ever died of it.', w / 2 + 96, this.floor - 60, 3);
  }

  /** A hop to one side and back, facing the way it goes. */
  private hop({ image, x, y }: { image: Image; x: number; y: number }, step: Step): void {
    const { dir, dx, dy } = MOVES[step];
    const name = image.name;
    const face = (frame: number): void => { image.setFrame(name ? `${name}:${frame}` : frame); };
    face(dir * 3 + 1);
    const { tweens } = this.stage.scene;
    tweens.killTweensOf(image);
    image.setPosition(x, y);
    tweens.add({ targets: image, x: x + dx * 2, y: y + dy * 2 - 5, duration: 110, yoyo: true, ease: 'Quad.easeOut', onComplete: () => face(0) });
  }

  private dance(step: Step): void {
    const { stage, me } = this;
    const good = this.steps.dance(step);
    this.hop(me, step);
    stage.audio.cue(good ? 'dhol' : 'tap', { volume: good ? 0.18 : 0.07, rate: good ? 1 + MOVES[step].turn * 0.08 : 0.8 });
    if (good === null) return;
    stage.shout(good ? 'Yes' : 'The other one', good ? 'gold' : 'bad');
    if (good) this.petals.emitParticleAt(me.x, me.y - 20, 8);
  }

  update(dt: number): void {
    const { stage, steps } = this;
    for (const event of steps.step(dt)) this.happen(event);
    const beat = Math.floor(steps.now);
    if (beat !== this.beat && !steps.over) {
      this.beat = beat;
      if (steps.phase === 'answer' || beat < 0) stage.audio.cue('tap', { volume: 0.07, rate: beat < 0 ? 1.4 : 1 });
    }
    this.draw();
  }

  private happen({ type, index }: StepEvent): void {
    const { stage, steps } = this;
    if (type === 'show') {
      for (const each of this.troupe) this.hop(each, steps.figure[index]);
      stage.audio.cue('dhol', { volume: 0.13, rate: 1 + MOVES[steps.figure[index]].turn * 0.08 });
    } else if (type === 'turn') stage.shout('Now you', 'info');
    else if (type === 'missed') stage.say(OFF[steps.asked % OFF.length], this.me.x, this.me.y - 58, 1.3);
    else this.next(index);
  }

  private next(round: number): void {
    const { stage, steps } = this;
    if (steps.over) return stage.end({ quality: steps.quality, score: Math.round(steps.quality * 100), words: `${steps.right} of ${steps.asked} steps` });
    stage.audio.cue('bell', { volume: 0.06 });
    if (steps.right > steps.asked * 0.6) stage.say(ON[round % ON.length], this.troupe[3].x, this.floor - 60, 1.8);
  }

  /** The figure as tiles over their heads: shown one by one, then his to fill. */
  private draw(): void {
    const { pen, steps, stage: { w, h } } = this;
    pen.clear();
    if (steps.over) return;
    const wide = steps.figure.length * 30;
    const showing = steps.phase === 'show';
    pen.fillStyle(0x1a1430, 0.7).fillRect(w / 2 - wide / 2 - 4, h - 62, wide + 6, 32);
    for (const [i, step] of steps.figure.entries()) {
      const x = w / 2 - wide / 2 + i * 30;
      const given = steps.given[i];
      const shown = showing ? steps.now >= i : given !== null;
      pen.fillStyle(!shown ? 0x3a3450 : showing || given ? MOVES[step].color : 0x6a6470, 1).fillRect(x, h - 58, 26, 24);
      if (shown) this.arrow(x + 13, h - 46, MOVES[step].turn);
      if (Math.floor(steps.now + (showing ? 0 : 0.5)) === i) pen.lineStyle(2, 0xffffff, 1).strokeRect(x - 1, h - 59, 28, 26);
    }
    if (!showing) pen.fillStyle(0xffffff, 0.9).fillRect(Math.round(w / 2 - wide / 2 + 13 + Math.max(-0.4, steps.now) * 30), h - 32, 3, 4);
  }

  private arrow(x: number, y: number, turn: number): void {
    const [cos, sin] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
    const at = (a: number, b: number): [number, number] => [x + a * cos - b * sin, y + a * sin + b * cos];
    this.pen.fillStyle(0xffffff, 1).fillTriangle(...at(8, 0), ...at(0, -7), ...at(0, 7)).lineStyle(4, 0xffffff, 1).lineBetween(...at(-7, 0), ...at(1, 0));
  }

  view(): ReturnType<Act['view']> {
    const { round, right, asked, phase } = this.steps;
    return { title: 'The circle', stats: [['Figure', `${Math.min(5, round + 1)} of 5`], ['Steps', `${right} of ${asked}`]], hint: phase === 'show' ? 'Watch them' : 'The same steps with the arrow keys, on the drum' };
  }
}
