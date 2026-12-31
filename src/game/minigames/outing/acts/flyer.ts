import type Phaser from 'phaser';
import { toySprites } from '../../../art/trips/toys.ts';
import { registerSprite } from '../../../textures.ts';
import { FIELD, SHOTS, Toy, type ToyEvent } from '../rules/toy.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
const FEET = 246;
const CAUGHT = ['Mine.', 'I have it. I had it the whole time.', 'My mother should have seen that.'];
const LOST = ['A child has it now. The child is not giving it back.', 'It has landed in somebody’s popcorn.', 'It is in the tree. We do not talk about the tree.'];

/** A rubber band, a light, and eight seconds of being seven years old. */
export class Flyer implements Act {
  private readonly toy = new Toy(Math.random);
  private readonly left: number;
  private readonly me: Image;
  private readonly light: Image;
  private readonly halo: Image;
  private readonly band: Image;
  private readonly mark: Phaser.GameObjects.Graphics;
  private readonly trail: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly hold: () => boolean;
  private readonly west: () => boolean;
  private readonly east: () => boolean;

  constructor(private readonly stage: ActStage) {
    const { scene, w } = stage;
    this.left = Math.round((w - FIELD) / 2);
    stage.scenery({ x: 582 - w / 2, y: 300 - stage.h, scale: 1, without: ['bench', 'chain', 'studio'] });
    for (const [key, sprite] of Object.entries(toySprites)) registerSprite(scene, 'outing-' + key, sprite);
    for (const [i, look] of ['boy', 'schoolgirl', 'sareeRed', 'girl', 'uncleSweater', 'sardar'].entries()) stage.person(look, this.left + 26 + i * 68, this.feet - 26 + (i * 7) % 11, 5 + i / 10, i % 2 ? 13 : 0);
    this.me = stage.me(0, this.feet, 20).setDepth(20);
    this.band = scene.add.image(0, 0, 'outing-band').setDepth(FRONT);
    this.light = scene.add.image(0, 0, 'outing-toy', 0).setDepth(FRONT + 2);
    this.halo = scene.add.image(0, 0, 'glow').setBlendMode('ADD').setScale(0.34).setTint(0x6fb8ff).setDepth(FRONT + 1);
    this.trail = scene.add.particles(0, 0, 'glow', { lifespan: 520, scale: { start: 0.09, end: 0 }, alpha: { start: 0.55, end: 0 }, tint: 0x8fd0ff, blendMode: 'ADD', emitting: false }).setDepth(FRONT + 1);
    this.mark = scene.add.graphics().setDepth(FRONT);
    this.hold = stage.hold('SPACE E');
    this.west = stage.hold('A LEFT');
    this.east = stage.hold('D RIGHT');
    stage.audio.bed('crowd', 0.07);
    stage.say('Pull it back until it hurts it. Not until it hurts you.', w / 2, this.feet - 60, 3);
  }

  private get feet(): number {
    return FEET - (300 - this.stage.h);
  }

  update(dt: number): void {
    for (const event of this.toy.step(dt, this.hold(), Number(this.east()) - Number(this.west()))) this.happen(event);
    this.draw();
  }

  private happen(event: ToyEvent): void {
    const { stage, toy } = this;
    const at = this.left + toy.man;
    if (event === 'end') return stage.end({ quality: toy.quality, score: toy.caught * 100 + toy.highest, words: `${toy.caught} of ${SHOTS} caught` });
    if (event === 'launch') return stage.audio.cue('whoosh', { volume: 0.14, rate: 1.2 });
    if (event === 'snap') {
      stage.audio.cue('grunt', { volume: 0.1 });
      stage.shout('Ouch', 'bad');
      return stage.say('That was my thumb.', at, this.feet - 44, 1.8);
    }
    const good = event === 'caught';
    stage.audio.cue(good ? 'pop' : 'groan', { volume: 0.1 });
    stage.shout(good ? 'Caught' : 'Gone', good ? 'gold' : 'info');
    const words = good ? CAUGHT : LOST;
    stage.say(words[toy.shots % words.length], good ? at : this.left + toy.x, this.feet - 44, 1.6);
  }

  private draw(): void {
    const { toy, stage, feet } = this;
    const running = toy.phase !== 'pull' && toy.phase !== 'rest' ? Number(this.east()) - Number(this.west()) : 0;
    const x = Math.round(this.left + toy.man);
    this.me.setX(x).setFrame(running ? (running < 0 ? 6 : 9) + 1 + Math.floor(stage.clock * 9) % 2 : toy.phase === 'fly' ? 3 : 0);
    const [lx, ly] = [Math.round(this.left + toy.x), Math.round(feet - 15 - toy.height + (toy.phase === 'pull' ? toy.pull * 9 : 0))];
    this.light.setPosition(lx, ly).setFrame(toy.phase === 'fly' ? Math.floor(stage.clock * 14) % 4 : 0).setVisible(toy.phase !== 'rest');
    this.halo.setPosition(lx, ly).setVisible(toy.phase !== 'rest').setAlpha(0.7 + Math.sin(stage.clock * 20) * 0.15);
    this.band.setPosition(x + 1, feet - 27).setVisible(toy.phase === 'ready' || toy.phase === 'pull');
    if (toy.phase === 'fly' && ly > 0) this.trail.emitParticleAt(lx, ly, 1);
    this.marks(x, lx, ly);
  }

  /** How hard he pulls, where the toy has gone when nobody can see it, and which way the wind goes. */
  private marks(x: number, lx: number, ly: number): void {
    const { toy, mark } = this;
    mark.clear();
    if (toy.phase === 'pull') {
      mark.fillStyle(0x1d1719, 0.85).fillRect(x + 14, this.feet - 42, 7, 38);
      const tall = Math.round(Math.min(1, toy.pull) * 34);
      mark.fillStyle(toy.pull > 1 ? 0xe8482f : 0x8fd0ff, 1).fillRect(x + 16, this.feet - 6 - tall, 3, tall);
    }
    if (toy.phase !== 'fly') return;
    mark.fillStyle(0x8fd0ff, 0.5).fillRect(lx - 4, this.feet - 1, 9, 1);
    if (ly < 34) mark.fillTriangle(lx - 4, 42, lx + 4, 42, lx, 36);
  }

  view(): ReturnType<Act['view']> {
    const { wind, shots, caught } = this.toy;
    return {
      title: 'Lights over India Gate', stats: [['Toy', `${Math.min(SHOTS, shots + 1)} of ${SHOTS}`], ['Caught', String(caught)], ['Wind', Math.abs(wind) < 5 ? 'none' : wind < 0 ? '← ' + -wind : wind + ' →']],
      hint: 'Hold Space: pull back · Let go: launch · Left and right: get under it',
    };
  }
}
