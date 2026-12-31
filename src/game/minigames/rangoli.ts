import Phaser from 'phaser';
import { BOWL, bowls, ground, hands, VIEW } from '../art/festivals/ground.ts';
import { cellAt, cellsOf, middleOf, opposite, paintFloor, PATTERNS, POWDERS, type Pattern } from '../art/festivals/floor.ts';
import { Pix, render } from '../art/pix.ts';
import { registerSprite } from '../textures.ts';
import { Minigame } from './base.ts';

type Image = Phaser.GameObjects.Image;

const PAPER = 'rangoli-floor';
const GRAINS = 'rangoli-grain';
/** Seconds of powder that a shape needs, and how long she takes to copy one. */
const POUR = 0.26;
const HERS = 0.42;
const REACH = 150;
/** Pixels a second, for a hand that is moved by keys. */
const PACE = 128;
/** The share of the floor after which it may be called finished. */
const ENOUGH = 0.8;

const LINES = [
  ['Lovely: You take that side. I take this side. We meet in the middle like civilised people.', 'Lovely: Slowly. It is a flower, not a form.', 'Lovely: Good colour. Brave colour.', 'Lovely: Nobody is walking here. NOBODY IS WALKING HERE.', 'Lovely: Your hand has stopped shaking.'],
  ['Lovely: You remember which side is yours. Good.', 'Lovely: Last year you held your breath for ten minutes. Breathe.', 'Lovely: Now you are putting it on like somebody who lives here.', 'Lovely: Sonu, if that ball comes one step nearer, it is my ball.', 'Lovely: My mother did this with rice. Then the ants had a festival too.'],
];

/** He pours one side of a pattern, and Lovely answers on the other. Nothing here can go wrong, only colourful. */
export class Rangoli extends Minigame {
  private pattern!: Pattern;
  private colors: string[] = [];
  private mine!: Image;
  private hers!: Image;
  private ring!: Image;
  private grains!: Phaser.GameObjects.Particles.ParticleEmitter;
  private keys!: Record<'w' | 'a' | 's' | 'd' | 'up' | 'left' | 'down' | 'right' | 'e' | 'space', Phaser.Input.Keyboard.Key>;
  private at = { x: 0, y: 0 };
  private chosen = 1;
  private poured = { cell: -1, for: 0 };
  /** What she still has to copy, and with what. */
  private orders: Array<{ cell: number; color: string }> = [];
  private copying = 0;
  private said = 0;

  constructor() {
    super('rangoli');
  }

  protected begin(): void {
    this.pattern = PATTERNS[Number(this.options.pattern)];
    Object.assign(this, { colors: cellsOf(this.pattern).map(() => '0'), at: { x: VIEW.x - 40, y: VIEW.y + 20 }, chosen: 1, poured: { cell: -1, for: 0 }, orders: [], copying: 0, said: 0 });
    this.paint();
    this.keys = this.input.keyboard!.addKeys({ w: 'W', a: 'A', s: 'S', d: 'D', up: 'UP', left: 'LEFT', down: 'DOWN', right: 'RIGHT', e: 'E', space: 'SPACE' }, false) as typeof this.keys;
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => this.follow(pointer));
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.reachFor(pointer));
    for (let i = 1; i < POWDERS.length; i++) this.press(['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN'][i - 1], () => this.choose(i));
    this.press('F ENTER', () => this.call());
    this.choose(1);
    this.tell();
  }

  // --- The picture ---

  /** Centred, and in whole pixels, whatever the size of the window. */
  private paint(): void {
    const camera = this.cameras.main;
    camera.setBackgroundColor(0x574a48).setRoundPixels(true);
    camera.setZoom(Math.max(1, Math.floor(Math.min(this.scale.width / 426, this.scale.height / 250)))).centerOn(VIEW.w / 2, VIEW.h / 2);
    registerSprite(this, 'rangoli-ground', ground);
    registerSprite(this, 'rangoli-bowls', bowls);
    for (const [key, sprite] of Object.entries(hands)) registerSprite(this, key, sprite);
    this.add.image(0, 0, 'rangoli-ground').setOrigin(0);
    if (!this.textures.exists(PAPER)) this.textures.createCanvas(PAPER, VIEW.r * 2 + 3, VIEW.r * 2 + 3);
    if (!this.textures.exists(GRAINS)) this.dot();
    this.add.image(VIEW.x, VIEW.y, PAPER);
    this.draw();
    this.ring = this.add.image(0, 0, 'glow').setScale(0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
    for (let i = 1; i < POWDERS.length; i++) this.add.image(...this.bowlAt(i), 'rangoli-bowls', i).setDepth(2);
    this.grains = this.add.particles(0, 0, GRAINS, { speedX: { min: -16, max: 16 }, speedY: { min: 10, max: 46 }, lifespan: 320, scale: { start: 1, end: 0.6 }, emitting: false, maxAliveParticles: 90 }).setDepth(4);
    this.hers = this.add.image(VIEW.x + 150, VIEW.y - 90, 'rangoli-hers', 0).setOrigin(0.25, 0.12).setFlipY(true).setDepth(5);
    this.mine = this.add.image(0, 0, 'rangoli-his', 0).setOrigin(0.25, 0.12).setDepth(6);
  }

  private dot(): void {
    const texture = this.textures.createCanvas(GRAINS, 2, 2)!;
    texture.getContext().fillStyle = '#ffffff';
    texture.getContext().fillRect(0, 0, 2, 2);
    texture.refresh();
  }

  private bowlAt(i: number): [number, number] {
    return [BOWL.x + 14, BOWL.y + (i - 1) * BOWL.step + 6];
  }

  private draw(): void {
    const size = VIEW.r * 2 + 3;
    const floor = { pattern: Number(this.options.pattern), colors: this.colors.join('') };
    const pix: Pix = render({ w: size, h: size, draw: p => paintFloor(p, VIEW.r + 1, VIEW.r + 1, VIEW.r, floor) });
    const texture = this.textures.get(PAPER) as Phaser.Textures.CanvasTexture;
    texture.getContext().putImageData(new ImageData(pix.data, size, size), 0, 0);
    texture.refresh();
  }

  // --- His hand ---

  private follow({ worldX, worldY }: Phaser.Input.Pointer): void {
    this.at = { x: worldX, y: worldY };
  }

  private reachFor(pointer: Phaser.Input.Pointer): void {
    this.follow(pointer);
    for (let i = 1; i < POWDERS.length; i++) {
      const [x, y] = this.bowlAt(i);
      if (Math.hypot(pointer.worldX - x, pointer.worldY - y) < 15) this.choose(i);
    }
  }

  private choose(i: number): void {
    this.chosen = i;
    const [x, y] = this.bowlAt(i);
    this.ring.setPosition(x, y);
    this.grains.setParticleTint(Phaser.Display.Color.HexStringToColor(POWDERS[i]).color);
    this.audio.cue('clank', { volume: 0.04, rate: 1.4 });
    this.poured = { cell: -1, for: 0 };
  }

  update(_: number, ms: number): void {
    const dt = Math.min(0.05, ms / 1000);
    const { w, a, s, d, up, left, down, right, e, space } = this.keys;
    this.at.x = Phaser.Math.Clamp(this.at.x + (Number(d.isDown || right.isDown) - Number(a.isDown || left.isDown)) * PACE * dt, VIEW.x - 200, VIEW.x + 200);
    this.at.y = Phaser.Math.Clamp(this.at.y + (Number(s.isDown || down.isDown) - Number(w.isDown || up.isDown)) * PACE * dt, VIEW.y - 125, VIEW.y + 125);
    const pours = e.isDown || space.isDown || (this.input.activePointer.isDown && this.at.x > BOWL.x + 34);
    this.mine.setPosition(this.at.x, this.at.y).setFrame(Number(pours));
    this.pour(pours, dt);
    this.copy(dt);
  }

  private pour(pours: boolean, dt: number): void {
    if (!pours) return;
    this.grains.emitParticleAt(this.at.x, this.at.y, 2);
    const cell = cellAt(this.pattern, (this.at.x - VIEW.x) / VIEW.r, (this.at.y - VIEW.y) / VIEW.r);
    if (cell < 0 || this.colors[cell] === String(this.chosen)) return;
    this.poured = { cell, for: this.poured.cell === cell ? this.poured.for + dt : dt };
    if (this.poured.for < POUR) return;
    this.fill(cell, String(this.chosen));
    this.audio.cue('pour', { volume: 0.05, rate: 1.5 });
    const across = opposite(this.pattern, cell);
    if (across !== cell && this.colors[across] !== String(this.chosen)) this.orders = [...this.orders.filter(order => order.cell !== across), { cell: across, color: String(this.chosen) }];
  }

  private fill(cell: number, color: string): void {
    this.colors[cell] = color;
    this.poured = { cell: -1, for: 0 };
    this.draw();
    this.tell();
    if (this.share() === 1 && !this.orders.length) this.audio.cue('quest', { volume: 0.1 });
  }

  // --- Her side ---

  private copy(dt: number): void {
    const [next] = this.orders;
    const goal = next ? middleOf(this.pattern, next.cell) : { x: 1.25, y: -0.72 };
    const [x, y] = [VIEW.x + goal.x * VIEW.r, VIEW.y + goal.y * VIEW.r];
    const quick = Math.min(1, dt * 9);
    this.hers.setPosition(this.hers.x + (x - this.hers.x) * quick, this.hers.y + (y - this.hers.y) * quick).setFrame(Number(!!next));
    if (!next || Math.hypot(this.hers.x - x, this.hers.y - y) > REACH / 12) return;
    if ((this.copying += dt) < HERS * (this.orders.length > 3 ? 0.4 : 1)) return;
    this.copying = 0;
    this.orders.shift();
    this.fill(next.cell, next.color);
  }

  // --- Words, and the end ---

  private share(): number {
    return this.colors.filter(color => color !== '0').length / this.colors.length;
  }

  private tell(): void {
    const share = this.share();
    const lines = LINES[(Number(this.options.year) - 1) % LINES.length];
    this.said = Math.min(lines.length - 1, Math.floor(share * lines.length));
    const hint = share >= ENOUGH ? 'F when it is finished' : 'Hold E or the mouse button to pour · 1 to 7 changes the colour';
    this.hud({ title: this.pattern.name, stats: [['Filled', `${Math.round(share * 100)}%`]], hint: `${lines[this.said]}  ·  ${hint}` });
  }

  private call(): void {
    if (this.share() < ENOUGH) return this.hud({ title: this.pattern.name, stats: [['Filled', `${Math.round(this.share() * 100)}%`]], hint: 'Lovely: Finished? There are holes in it. I can see the lane.' });
    for (const { cell, color } of this.orders) this.colors[cell] = color;
    this.draw();
    (this.options.save as (colors: string) => void)(this.colors.join(''));
    this.audio.cue('applause', { volume: 0.12 });
    this.finish({ finished: true, won: true, score: 0 });
  }
}
