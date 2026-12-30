import type Phaser from 'phaser';
import { Pix } from '../../../art/pix.ts';
import { INK } from '../../../art/landmarks/kit.ts';
import { Pot, RINGS, WANTED } from '../rules/pot.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';

const TALL = 7;
const BOX = { w: 220, h: RINGS * TALL + 46, foot: RINGS * TALL + 12 } as const;
/** The pot is drawn this much wider than it is reckoned. */
const WIDE = 1.35;
const CLAY = [[-1, '#6f3a26'], [-0.72, '#8f4e34'], [-0.3, '#b06a48'], [0.25, '#c98560'], [0.62, '#b06a48'], [0.86, '#8f4e34']] as const;
const SAID = ['It is alive. Do not frighten it.', 'Water! Water is patience that you can see.', 'The thumb wants to be famous. Hold it back.', 'Round it off. Round. No, that is an egg.'];

const between = (rings: readonly number[], row: number): number => {
  const at = Math.max(0, Math.min(RINGS - 1.001, (row - TALL / 2) / TALL));
  const i = Math.floor(at);
  return (rings[i] + (rings[i + 1] - rings[i]) * (at - i)) * WIDE;
};

/** The wheel, what is on it, where it should have been, and two hands. */
function paint(pot: Pot, clock: number): Pix {
  const p = new Pix(BOX.w, BOX.h);
  const middle = BOX.w / 2;
  p.oval(middle, BOX.foot + 6, 78, 14, INK);
  p.oval(middle, BOX.foot + 4, 77, 13, '#6a4a34');
  p.oval(middle, BOX.foot + 3, 74, 11, '#8a6244');
  for (let i = 0; i < 3; i++) p.oval(Math.round(middle + Math.cos(clock * 9 + i * 2.1) * 60), Math.round(BOX.foot + 3 + Math.sin(clock * 9 + i * 2.1) * 8), 4, 1, '#c98560');
  for (let row = 0; row < RINGS * TALL; row++) {
    const lean = Math.sin(clock * 17) * pot.wobble * (row / 14);
    const half = between(pot.rings, row);
    const y = BOX.foot - row;
    for (const [i, [from, color]] of CLAY.entries()) {
      const to = CLAY[i + 1]?.[0] ?? 1;
      p.rect(Math.round(middle + lean + half * from), y, Math.max(1, Math.round(half * to) - Math.round(half * from)), 1, color);
    }
    if ((row + Math.floor(clock * 24)) % 9 === 0) p.rect(Math.round(middle + lean - half * 0.7), y, Math.round(half * 1.3), 1, '#e0a07a', 0.45);
  }
  const lip = between(pot.rings, RINGS * TALL) - 1;
  p.oval(middle, BOX.foot - RINGS * TALL, Math.round(lip), 4, '#c98560');
  p.oval(middle, BOX.foot - RINGS * TALL, Math.round(lip) - 3, 2, '#4f2a1c');
  for (let row = 0; row < RINGS * TALL; row += 3) for (const side of [-1, 1]) p.rect(Math.round(middle + side * between(WANTED, row)) - 1, BOX.foot - row, 2, 2, '#fff6dc');
  hands(p, pot, middle);
  return p;
}

function hands(p: Pix, { hand, rings }: Pot, middle: number): void {
  const row = hand * TALL + 3;
  for (const side of [-1, 1]) {
    const x = Math.round(middle + side * (between(rings, row) + 4));
    const y = Math.round(BOX.foot - row);
    for (let i = 0; i < 26; i++) p.rect(x + side * (4 + i) - 3, y + 2 + Math.round(i * 0.7), 7, 8, i > 16 ? '#5f7a94' : '#a87048');
    p.oval(x + side * 3, y + 2, 6, 6, '#a87048');
    p.oval(x + side * 2, y - 1, 4, 3, '#c08a60');
    for (const k of [-3, 0, 3]) p.rect(x - 2, y + k + 1, 5, 2, '#c08a60');
    p.rect(x - 1, y - 4, 3, 5, '#8a5a3c');
  }
}

/** The potter’s wheel. It goes round. He does not have to. */
export class Clay implements Act {
  private readonly pot = new Pot();
  private readonly image: Phaser.GameObjects.Image;
  private readonly keys: Record<'up' | 'down' | 'in' | 'out' | 'wet', () => boolean>;
  private readonly drops: Phaser.GameObjects.Particles.ParticleEmitter;
  private said = 0;

  constructor(private readonly stage: ActStage) {
    const { scene, w, h } = stage;
    stage.scenery({ x: 250 - w / 4, y: 60, scale: 2, without: ['wheel', 'bin', 'metro'] });
    scene.add.graphics().setDepth(FRONT - 3).fillStyle(0x2a1a14, 0.45).fillRect(0, 0, w, h);
    stage.image('trips-dillihaat', w / 2 - 142, h - 40, FRONT - 1, 'potter:0').setScale(2);
    this.image = scene.add.image(w / 2, h - 30, stage.picture('pot', paint(this.pot, 0))).setOrigin(0.5, 1).setDepth(FRONT);
    this.drops = scene.add.particles(0, 0, stage.picture('water', drop()), { speed: { min: 20, max: 80 }, gravityY: 240, lifespan: 420, emitting: false }).setDepth(FRONT + 1);
    this.keys = { up: stage.hold('W UP'), down: stage.hold('S DOWN'), in: stage.hold('A LEFT'), out: stage.hold('D RIGHT'), wet: stage.hold('SPACE E') };
    stage.audio.bed('bazaar', 0.05);
    stage.say(SAID[0], w / 2 - 142, h - 96, 3);
  }

  update(dt: number): void {
    const { pot, stage, keys } = this;
    const wet = keys.wet();
    const press = Number(keys.out()) - Number(keys.in());
    const event = pot.step(dt, Number(keys.up()) - Number(keys.down()), press, wet);
    if (event === 'slump') this.slump();
    if (event === 'end') stage.end({ quality: pot.quality, score: Math.round(pot.quality * 100), words: pot.quality > 0.75 ? 'A pot' : pot.quality > 0.4 ? 'Nearly a pot' : 'An ashtray' });
    if (!pot.over && stage.clock > (this.said + 1) * 9) stage.say(SAID[++this.said % SAID.length], stage.w / 2 - 142, stage.h - 96, 2.8);
    if (wet && !pot.over && Math.random() < 0.5) this.drops.emitParticleAt(stage.w / 2 + (Math.random() - 0.5) * 90, stage.h - 40 - pot.hand * TALL, 2);
    if (wet && Math.random() < dt * 4) stage.audio.cue('splash', { volume: 0.03, rate: 1.6 });
    stage.picture('pot', paint(pot, pot.over ? 0 : stage.clock));
    this.image.setVisible(true);
  }

  private slump(): void {
    const { stage } = this;
    stage.audio.cue('groan', { volume: 0.09 });
    stage.shout('It sat down', 'bad');
    stage.scene.cameras.main.shake(200, 0.005);
  }

  view(): ReturnType<Act['view']> {
    const { left, quality, wobble } = this.pot;
    return {
      title: 'The potter’s wheel', stats: [['Seconds', String(Math.ceil(left))], ['Like his', `${Math.round(quality * 100)}%`]], meters: [{ label: 'Wobble', value: Math.round(wobble * 50) / 50, tone: wobble > 0.6 ? 'bad' : 'info' }],
      hint: 'Up and down: move the hands · Left: press in · Right: push out · Space: water, when it wobbles',
    };
  }
}

const drop = (): Pix => {
  const p = new Pix(2, 3);
  p.rect(0, 0, 2, 3, '#bfe4f4');
  return p;
};
