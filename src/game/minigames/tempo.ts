import type Phaser from 'phaser';
import { bed, CELL, thing, VIEW } from '../art/homes/tempo.ts';
import { BED, careOf, cargo, fits, sizeOf, worry, type Piece, type Placed } from '../life/property/loading.ts';
import { registerSprite } from '../textures.ts';
import { Minigame } from './base.ts';

type Image = Phaser.GameObjects.Image;

/** How long the driver hums before he starts the engine, and what each friend on the pavement adds. */
const PATIENCE = 80;
const PER_FRIEND = 15;
const WAITING: Piece = { id: '', name: '', w: 0, h: 0, kind: 'plain', color: '' };
const FITTED = ['It fits. Of course it fits. I have been doing this in my head since Tuesday.', 'Turn it. No, the other other way.', 'In the village we did this with a goat on top.', 'That is a corner. You have to respect a corner.'];
/** What the player has to know about each thing before he puts it anywhere. */
const KINDS: Record<Piece['kind'], string> = { soft: 'Soft', heavy: 'Heavy', fragile: 'Breaks easily', plain: 'Sturdy' };
const WORRIES = { safe: 'It leans on something soft. It will sleep all the way.', loose: 'It has room to dance. Things that dance break.', squeezed: 'Next to something heavy. The first pothole will introduce them.' } as const;

/** What goes on the second trip goes with whoever is left, and in whatever order. */
const HURRIED = 0.08;

/** Everything he owns, in squares, and one tempo. */
export class TempoGame extends Minigame {
  private loaded: Placed[] = [];
  private queue: Piece[] = [];
  private held!: Placed;
  private ghost!: Image;
  private frame!: Phaser.GameObjects.Graphics;
  private images: Image[] = [];
  private waiting: Image[] = [];
  private left = 0;
  private said = '';

  constructor() {
    super('tempo');
  }

  protected begin(): void {
    Object.assign(this, { loaded: [], queue: cargo(this.state), images: [], waiting: [], left: PATIENCE + PER_FRIEND * Number(this.options.friends ?? 0), said: 'Soft things beside cups. Heavy things beside nothing that you love.' });
    this.paint();
    this.keys();
    this.take();
  }

  protected override score(): number {
    return careOf(this.loaded);
  }

  private paint(): void {
    const camera = this.cameras.main;
    camera.setBackgroundColor(0x7d7268).setRoundPixels(true);
    camera.setZoom(Math.max(1, Math.floor(Math.min(this.scale.width / VIEW.w, this.scale.height / VIEW.h)))).centerOn(VIEW.w / 2, VIEW.h / 2);
    registerSprite(this, 'tempo-bed', bed);
    this.add.image(0, 0, 'tempo-bed').setOrigin(0);
    this.ghost = this.add.image(0, 0, 'tempo-bed').setDepth(5);
    this.frame = this.add.graphics().setDepth(6);
  }

  private keys(): void {
    const moves = { 'A LEFT': [-1, 0], 'D RIGHT': [1, 0], 'W UP': [0, -1], 'S DOWN': [0, 1] } as const;
    for (const [keys, [x, y]] of Object.entries(moves)) this.press(keys, () => this.move(x, y));
    this.press('R Q', () => this.turn());
    this.press('E SPACE ENTER', () => this.put());
    this.press('X BACKSPACE', () => this.back());
    this.input.on('pointermove', ({ worldX, worldY }: Phaser.Input.Pointer) => this.point(worldX, worldY));
    this.input.on('pointerdown', ({ worldX, worldY }: Phaser.Input.Pointer) => { this.point(worldX, worldY); this.put(); });
  }

  // --- One thing at a time ---

  private take(): void {
    const piece = this.queue.shift();
    if (!piece) return this.close();
    this.held = { piece, x: Math.floor((BED.w - piece.w) / 2), y: Math.floor((BED.h - piece.h) / 2), turned: false };
    this.ghost.setTexture(this.look(piece)).setVisible(true);
    this.pavement();
    this.draw();
  }

  private look(piece: Piece): string {
    registerSprite(this, 'tempo-' + piece.id, thing(piece));
    return 'tempo-' + piece.id;
  }

  /** The next few things, standing in the road in front of the cabin. */
  private pavement(): void {
    for (const image of this.waiting) image.destroy();
    this.waiting = this.queue.slice(0, 4).map((piece, i) => this.add.image(386, 62 + i * 44, this.look(piece)).setScale(i ? 0.7 : 0.8));
  }

  private clamp(): void {
    const { w, h } = sizeOf(this.held);
    this.held.x = Math.max(0, Math.min(BED.w - w, this.held.x));
    this.held.y = Math.max(0, Math.min(BED.h - h, this.held.y));
    this.draw();
  }

  private move(x: number, y: number): void {
    this.held.x += x;
    this.held.y += y;
    this.clamp();
    this.audio.cue('tick');
  }

  private point(x: number, y: number): void {
    const { w, h } = sizeOf(this.held);
    this.held.x = Math.round((x - VIEW.bed.x) / CELL - w / 2);
    this.held.y = Math.round((y - VIEW.bed.y) / CELL - h / 2);
    this.clamp();
  }

  private turn(): void {
    this.held.turned = !this.held.turned;
    this.clamp();
    this.audio.cue('whoosh');
  }

  private middle({ x, y, ...rest }: Placed): [number, number] {
    const { w, h } = sizeOf(rest);
    return [VIEW.bed.x + (x + w / 2) * CELL, VIEW.bed.y + (y + h / 2) * CELL];
  }

  private put(): void {
    const { held, loaded: load } = this;
    if (!held.piece.id) return;
    if (!fits(load, held)) {
      this.said = 'Two things in one place. Physics is against it, and so am I.';
      return void this.audio.cue('error');
    }
    this.loaded = [...load, held];
    this.images.push(this.drop(held));
    this.said = held.piece.kind === 'fragile' ? WORRIES[worry(this.loaded, held)] : FITTED[this.loaded.length % FITTED.length];
    this.audio.cue('clank');
    this.take();
  }

  /** It lands, and the springs of the tempo say something. */
  private drop(one: Placed): Image {
    const image = this.add.image(...this.middle(one), 'tempo-' + one.piece.id).setAngle(one.turned ? 90 : 0).setDepth(2).setScale(1.12);
    this.tweens.add({ targets: image, scale: 1, duration: 130, ease: 'Quad.easeIn' });
    if (one.piece.kind === 'heavy') this.cameras.main.shake(90, 0.004);
    return image;
  }

  private back(): void {
    const last = this.loaded.at(-1);
    if (!last || !this.held.piece.id) return;
    this.queue.unshift(this.held.piece);
    this.queue.unshift(last.piece);
    this.loaded = this.loaded.slice(0, -1);
    this.images.pop()?.destroy();
    this.take();
  }

  private draw(): void {
    const { held, ghost, frame } = this;
    const fine = fits(this.loaded, held);
    const { w, h } = sizeOf(held);
    ghost.setPosition(...this.middle(held)).setAngle(held.turned ? 90 : 0).setAlpha(0.85);
    if (fine) ghost.clearTint(); else ghost.setTint(0xff7a6a);
    frame.clear().lineStyle(2, fine ? 0xfff6e2 : 0xe0583f, 1).strokeRect(VIEW.bed.x + held.x * CELL, VIEW.bed.y + held.y * CELL, w * CELL, h * CELL);
  }

  // --- The driver ---

  override update(_time: number, delta: number): void {
    if (!this.held.piece.id) return;
    this.left -= delta / 1000;
    if (this.left <= 0) return this.close();
    const { piece } = this.held;
    this.hud({
      title: 'Load the van',
      stats: [['Now', piece.name], ['It is', KINDS[piece.kind]], ['Still on the pavement', String(this.queue.length)]],
      meters: [{ label: 'The driver’s patience', value: this.left / (PATIENCE + PER_FRIEND * 3), tone: this.left < 15 ? 'bad' : 'gold' }, { label: 'Packed with care', value: careOf(this.loaded), tone: 'good' }],
      hint: `“${this.said}” · Arrows move, R turns, E puts it down, X takes the last one back`,
    });
  }

  private close(): void {
    const behind = this.held.piece.id ? this.queue.length + 1 : 0;
    this.held = { ...this.held, piece: WAITING };
    this.ghost.setVisible(false);
    this.frame.clear();
    this.audio.cue(behind ? 'groan' : 'cheer');
    this.finish({ finished: true, won: !behind, score: Math.max(0, careOf(this.loaded) - behind * HURRIED), extra: { behind } });
  }
}
