import { DOOR, DOORWAY, doorway, hall, hand, leaf, pencilMark, STAND } from '../../game/art/doorway.ts';
import { blend, paintFigure, sitterOf, STILL, type Gesture, type Sitter, type Stance } from '../../game/art/figure/portrait.ts';
import { Pix, render, type Sprite } from '../../game/art/pix.ts';
import type { Draft } from '../../game/life/body.ts';
import { el } from '../dom.ts';
import type { Field } from './landlady.ts';

/** How he answers a change, and how far down he looks while he does it. */
const ANSWERS: Partial<Record<Field, { gesture: Gesture; look: number; nod: number }>> = {
  hair: { gesture: 'hair', look: 0.12, nod: 0 }, hairColor: { gesture: 'hair', look: -0.12, nod: 0 }, face: { gesture: 'chin', look: 0.16, nod: -0.6 },
  glasses: { gesture: 'glasses', look: 0, nod: -2 }, build: { gesture: 'strap', look: 0, nod: 0.6 }, shirt: { gesture: 'shirt', look: 0, nod: 2 },
  skin: { gesture: 'none', look: -0.4, nod: 0 }, height: { gesture: 'none', look: 0.3, nod: -1 },
};
/** Seconds. */
const MORPH = 0.26;
const RAISE = 0.16;
const HOLD = 0.75;
const MEASURE = 1.5;
const FRAME = 1 / 24;

const clamp = (value: number): number => Math.max(0, Math.min(1, value));
const ease = (t: number): number => { const at = clamp(t); return at * at * (3 - 2 * at); };

function canvasOf(sprite: Sprite): HTMLCanvasElement {
  return toCanvas(render(sprite), el('canvas'));
}

function toCanvas(pix: Pix, canvas: HTMLCanvasElement): HTMLCanvasElement {
  if (canvas.width !== pix.w) [canvas.width, canvas.height] = [pix.w, pix.h];
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
  return canvas;
}

/** The doorway with him in it. He breathes, looks about, and answers every change of the draft. */
export class Stage {
  private readonly canvas = el('canvas');
  readonly root = el('div', 'creator-stage', this.canvas);
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly scene = canvasOf(doorway);
  private readonly leaf = canvasOf(leaf);
  private readonly hall = canvasOf(hall);
  private readonly hand = canvasOf(hand);
  private readonly live = el('canvas');
  private readonly watcher = new ResizeObserver(() => this.fit());
  private from: Sitter;
  private to: Sitter;
  private name: string;
  private field: Field = 'height';
  private changed = -9;
  private measured = -9;
  /** When the door opened, or never. */
  private left = Infinity;
  private gone: (() => void) | null = null;
  private view = { x: 0, y: 0 };
  private time = 0;
  private last = 0;
  private timer = 0;

  constructor(draft: Draft) {
    this.from = this.to = this.sitter(draft);
    this.name = draft.name;
    this.watcher.observe(this.root);
    this.timer = requestAnimationFrame(this.run);
  }

  destroy(): void {
    cancelAnimationFrame(this.timer);
    this.watcher.disconnect();
  }

  show(draft: Draft, field: Field): void {
    this.from = blend(this.from, this.to, this.morph());
    this.to = this.sitter(draft);
    this.name = draft.name;
    // A hand that is already up stays up.
    this.changed = this.field === field && this.time - this.changed < HOLD ? this.time - RAISE : this.time;
    this.field = field;
    if (field === 'height') this.measured = this.time;
    if (this.still) this.draw();
  }

  /** The door opens and he goes in. */
  leave(): Promise<void> {
    if (this.still) return Promise.resolve();
    this.left = this.time;
    return new Promise(done => { this.gone = done; });
  }

  private sitter({ look, build }: Draft): Sitter {
    return sitterOf({ look: { ...look }, build, outfit: 'casual', tight: false });
  }

  private morph(): number {
    return this.still ? 1 : ease((this.time - this.changed) / MORPH);
  }

  private readonly run = (now: number): void => {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    if (dt >= FRAME * 0.9) {
      this.last = now;
      this.time += dt;
      if (!this.still) this.draw();
      // Counted in frames that were shown: the street loads at the same time.
      if (this.time - this.left > 1.4) this.gone?.();
    }
    this.timer = requestAnimationFrame(this.run);
  };

  /** Whole-number pixels, with the door in the part of the window that the form leaves free. */
  private fit(): void {
    const { clientWidth: width, clientHeight: height } = this.root;
    if (!width || !height) return;
    // The form lies over the right half of a wide window, and below him in a narrow one.
    const beside = height === innerHeight;
    const scale = Math.max(Math.ceil(width / DOORWAY.w), Math.round(height / (beside ? 270 : 165)), 1);
    [this.canvas.width, this.canvas.height] = [Math.ceil(width / scale), Math.ceil(height / scale)];
    [this.canvas.style.width, this.canvas.style.height] = [this.canvas.width * scale + 'px', this.canvas.height * scale + 'px'];
    this.view = {
      x: Math.max(0, Math.round(DOOR.x - this.canvas.width * (beside ? 0.27 : 0.5))),
      y: beside ? DOORWAY.h - this.canvas.height : STAND + 14 - this.canvas.height,
    };
    this.draw();
  }

  private draw(): void {
    const ctx = this.canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, -this.view.x, -this.view.y);
    ctx.drawImage(this.scene, 0, 0);
    this.drawDoor(ctx);
    const sitter = blend(this.from, this.to, this.morph());
    this.drawHim(ctx, sitter);
    this.drawHand(ctx, sitter.height);
  }

  private drawDoor(ctx: CanvasRenderingContext2D): void {
    const open = ease((this.time - this.left) / 0.55);
    const [left, top, half] = [DOOR.x - DOOR.w / 2, DOOR.floor - DOOR.h, DOOR.w / 2];
    const width = Math.round(half * (1 - 0.86 * open));
    if (open) ctx.drawImage(this.hall, left, top);
    ctx.drawImage(this.leaf, left, top, width, DOOR.h);
    ctx.save();
    ctx.translate(DOOR.x + half, top);
    ctx.scale(-1, 1);
    ctx.drawImage(this.leaf, 0, 0, width, DOOR.h);
    ctx.restore();
  }

  /** Draws him, and the line that belongs to him, on a small picture of their own. */
  private drawHim(ctx: CanvasRenderingContext2D, sitter: Sitter): void {
    const pix = new Pix(DOOR.w + 2 * DOOR.jamb, 160);
    const corner = { x: DOOR.x - pix.w / 2, y: STAND + 5 - pix.h };
    const gone = this.time - this.left;
    pix.offset(-corner.x, -corner.y);
    pencilMark(pix, sitter.height, this.name, clamp((this.time - this.measured - 0.3) / 0.3));
    pix.offset(0);
    if (gone < 1.35) paintFigure(pix, DOOR.x - corner.x, STAND - corner.y - Math.round(5 * ease((gone - 0.6) / 0.7)), sitter, this.stance());
    ctx.drawImage(toCanvas(pix, this.live), corner.x, corner.y);
  }

  private stance(): Stance {
    if (this.still) return STILL;
    const { time, left } = this;
    if (time > left) {
      const turn = ease((time - left - 0.25) / 0.35);
      return { ...STILL, yaw: Math.PI * turn, stride: turn === 1 ? (time - left) * 1.7 : null };
    }
    const answer = ANSWERS[this.field];
    const since = time - this.changed;
    const raised = Math.min(ease(since / RAISE), 1 - ease((since - HOLD) / 0.25));
    const [look, nod] = [this.glance(), 0].map((idle, i) => idle + ((answer ? [answer.look, answer.nod][i] : 0) - idle) * raised);
    return {
      yaw: 0.05 * Math.sin(time * 0.5), look, nod, breath: 0.5 + 0.5 * Math.sin(time * 1.9),
      // Being measured makes anybody taller for a second.
      slouch: 1.4 * (1 - ease((MEASURE - (time - this.measured)) / 0.5)), sway: Math.sin(time * 0.37),
      gesture: answer?.gesture ?? 'none', raised, blink: time % 3.7 < 0.13 || (time % 9.1 > 9 && time > 1), stride: null,
    };
  }

  /** Somewhere else every few seconds: the marks on the door, the street, the form. */
  private glance(): number {
    const places = [0, 0.34, 0, -0.42, 0.1, 0.5, 0, -0.2];
    const at = this.time / 2.6;
    const [from, to] = [places[Math.floor(at) % places.length], places[Math.floor(at + 1) % places.length]];
    return from + (to - from) * ease((at % 1 - 0.8) / 0.2);
  }

  /** She only reaches in to draw the line. */
  private drawHand(ctx: CanvasRenderingContext2D, height: number): void {
    const since = this.time - this.measured;
    if (this.still || since > MEASURE) return;
    const away = 1 - Math.min(ease(since / 0.28), 1 - ease((since - MEASURE + 0.4) / 0.4));
    const along = clamp((since - 0.3) / 0.3) * (DOOR.jamb - 6);
    ctx.drawImage(this.hand, Math.round(DOOR.x + DOOR.w / 2 + 1 + along + away * 120), Math.round(STAND - height - 5));
  }
}
