import type Phaser from 'phaser';
import { paintPrint, PRINT } from '../../art/trips/print.ts';
import { judge, keep, type Verdict } from '../../life/outings/album.ts';
import { applyEffects } from '../../life/effects.ts';
import { patchOutings } from '../../life/outings/places.ts';
import { savePrint } from '../../life/outings/prints.ts';
import type { Pix } from '../../art/pix.ts';
import type { World } from '../world.ts';
import { find, type Frame, type Sighting } from './finder.ts';

/** Widths of what the lens takes in. A frame is always three to two. */
const LENSES = [144, 96, 216] as const;
const PACE = 105;
/** Seconds until the hands are quiet. */
const QUIET = 1.1;
const LOOKS = 0.2;
/** Seconds the print stays, and how long no impatient finger can wave it away. */
const SHOWN = 3.6;
const HOLDS = 0.6;
const OVER = 1e6;
const PRINTED = { w: 288, h: 192 } as const;
const NOTHING = ['A picture of nothing. It has come out very well.', 'I believe that this is art.', 'My thumb. Three quarters of my thumb.'] as const;

type Keys = Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key[]>;

/** The telephone, held in front of his face. Time does not stop for it. */
export class Camera {
  private open = false;
  private x = 0;
  private y = 0;
  private lens = 0;
  private steady = 0;
  private looked = 0;
  private sight: Sighting | null = null;
  private pen: Phaser.GameObjects.Graphics | null = null;
  private print: Phaser.GameObjects.Image[] = [];
  private printed = 0;
  private busy = false;
  private readonly keys: Keys;

  constructor(private readonly world: World, private readonly farLeft: () => number | null) {
    const { scene } = world;
    const key = (...names: string[]): Phaser.Input.Keyboard.Key[] => names.map(name => scene.input.keyboard!.addKey(name, false));
    this.keys = { up: key('W', 'UP'), down: key('S', 'DOWN'), left: key('A', 'LEFT'), right: key('D', 'RIGHT') };
    scene.input.keyboard!.on('keydown', this.onKey, this);
  }

  raise(): void {
    const { world } = this;
    if (this.open) return;
    if (!world.free) return world.toast('Not now', { icon: 'snapshot', text: 'Your hands are busy.' });
    if (world.state.riding || world.state.pushing) return world.speak('Both hands are on the handlebars. The photograph would be of a drain.');
    world.occupy(true);
    this.open = true;
    [this.x, this.y] = [world.player.x, world.player.y - 24];
    this.steady = this.looked = 0;
    this.pen = world.scene.add.graphics().setDepth(OVER);
  }

  private lower(): void {
    this.open = this.busy = false;
    this.pen?.destroy();
    this.pen = null;
    this.away();
    this.world.hud({ type: 'minigame', view: null });
    this.world.occupy(false);
  }

  private onKey(event: KeyboardEvent): void {
    if (!this.open || event.repeat || this.busy) return;
    if (event.code === 'Escape' || event.code === 'KeyQ') this.world.scene.time.delayedCall(0, () => this.lower());
    else if (this.print.length) this.dismiss();
    else if (event.code === 'Space' || event.code === 'Enter') this.shoot();
    else if (event.code === 'KeyE') this.turn();
  }

  private turn(): void {
    this.lens = (this.lens + 1) % LENSES.length;
    this.world.audio.cue('tick', { volume: 0.08 });
  }

  private get frame(): Frame {
    const w = LENSES[this.lens];
    const h = w * 2 / 3;
    return { x: Math.round(this.x - w / 2), y: Math.round(this.y - h / 2), w, h };
  }

  // --- Looking ---

  update(dt: number): void {
    if (!this.open) return;
    if (this.world.state.phase !== 'exploring') return this.lower();
    if (this.print.length) {
      if ((this.printed -= dt) <= 0) this.away();
      return;
    }
    if (this.busy) return;
    this.aim(dt);
    if ((this.looked -= dt) <= 0) {
      this.looked = LOOKS;
      this.sight = find(this.world.scene, this.frame, this.world.state, this.farLeft());
      this.tell();
    }
    this.draw();
  }

  private aim(dt: number): void {
    const held = (keys: Phaser.Input.Keyboard.Key[]): number => Number(keys.some(({ isDown }) => isDown));
    const [dx, dy] = [held(this.keys.right) - held(this.keys.left), held(this.keys.down) - held(this.keys.up)];
    this.steady = dx || dy ? Math.max(0, this.steady - dt * 3) : Math.min(1, this.steady + dt / QUIET);
    const { now } = this.world.scene.time;
    const shake = (1 - this.steady) * 9;
    const { worldView: view } = this.world.scene.cameras.main;
    const { w, h } = this.frame;
    this.x = Math.max(view.x + w / 2 + 2, Math.min(view.right - w / 2 - 2, this.x + (dx * PACE + Math.sin(now / 310) * shake) * dt));
    this.y = Math.max(view.y + h / 2 + 2, Math.min(view.bottom - h / 2 - 2, this.y + (dy * PACE + Math.cos(now / 370) * shake) * dt));
  }

  private tell(): void {
    const { sight, world: { state } } = this;
    const best = sight && state.life.outings.album[sight.subject.id];
    this.world.hud({ type: 'minigame', view: {
      title: sight ? sight.subject.name : 'Nothing yet', stats: sight ? [['Best so far', best ? `${best.stars} of 5` : 'none']] : [], meters: [{ label: 'Steady', value: Math.round(this.steady * 10) / 10, tone: this.steady > 0.9 ? 'good' : 'info' }],
      hint: 'Arrow keys: move · E: another lens · Space: take it · Esc: put it away',
    } });
  }

  private draw(): void {
    const pen = this.pen!;
    const { x, y, w, h } = this.frame;
    const { worldView: view } = this.world.scene.cameras.main;
    pen.clear().fillStyle(0x0c0a08, 0.42).fillRect(view.x, view.y, view.width, y - view.y).fillRect(view.x, y + h, view.width, view.bottom - y - h).fillRect(view.x, y, x - view.x, h).fillRect(x + w, y, view.right - x - w, h);
    pen.fillStyle(0xffffff, 0.22);
    for (const k of [1, 2]) pen.fillRect(Math.round(x + w * k / 3), y, 1, h).fillRect(x, Math.round(y + h * k / 3), w, 1);
    pen.fillStyle(this.sight ? 0xffd24a : 0xffffff, 1);
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]] as const) pen.fillRect(sx > 0 ? cx : cx - 10, sy > 0 ? cy : cy - 2, 10, 2).fillRect(sx > 0 ? cx : cx - 2, sy > 0 ? cy : cy - 10, 2, 10);
  }

  // --- The photograph ---

  private shoot(): void {
    const { world: { scene, state, audio } } = this;
    const sight = find(scene, this.frame, state, this.farLeft());
    const verdict = sight && judge(sight.subject, { ...sight.framing, steady: this.steady }, state);
    this.busy = true;
    this.pen!.clear();
    audio.cue('tick', { volume: 0.3, rate: 0.8 });
    const { x, y, w, h } = this.frame;
    const { worldView: view, zoom } = scene.cameras.main;
    (scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer).snapshotArea(Math.round((x - view.x) * zoom), Math.round((y - view.y) * zoom), Math.round(w * zoom), Math.round(h * zoom), (image) => {
      if (!this.open) return;
      this.busy = false;
      scene.cameras.main.flash(180, 255, 252, 240);
      if (sight && verdict) this.develop(sight, verdict, image as HTMLImageElement);
      else this.world.speak(NOTHING[Math.floor(scene.time.now) % NOTHING.length]);
    });
  }

  private develop({ subject }: Sighting, verdict: Verdict, image: HTMLImageElement): void {
    const { world } = this;
    const canvas = this.sheet('trips-shot', PRINTED.w, PRINTED.h);
    canvas.getContext().imageSmoothingEnabled = false;
    canvas.getContext().drawImage(image, 0, 0, PRINTED.w, PRINTED.h);
    canvas.refresh();
    let news = '';
    world.apply((state) => {
      const { film } = state.life.outings;
      const taken = keep(film ? state : patchOutings(state, { film: crypto.randomUUID().slice(0, 8) }), subject.id, verdict.stars);
      if (!taken.better) return taken.state;
      news = taken.first ? 'New in the album' : 'Better than the old one';
      return applyEffects(taken.state, { fun: (taken.first ? 6 : 2) + verdict.stars, xp: { charm: taken.first ? 12 : 4 } });
    });
    if (news) void savePrint(world.state.life.outings.film, subject.id, canvas.getCanvas().toDataURL('image/webp', 0.9));
    this.show(subject.name, verdict);
    if (news) world.toast(news, { icon: 'snapshot', tone: 'gold', text: `${subject.name}, ${verdict.stars} of 5` });
    world.speak(verdict.remark, 4200);
  }

  private sheet(key: string, w: number, h: number): Phaser.Textures.CanvasTexture {
    const { textures } = this.world.scene;
    return textures.exists(key) ? textures.get(key) as Phaser.Textures.CanvasTexture : textures.createCanvas(key, w, h)!;
  }

  private paper(pix: Pix): string {
    const texture = this.sheet('trips-print', pix.w, pix.h);
    texture.getContext().putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
    texture.refresh();
    return texture.key;
  }

  private show(name: string, { stars }: Verdict): void {
    const { scene, audio } = this.world;
    const { worldView: view } = scene.cameras.main;
    const [x, y] = [Math.round(view.centerX - PRINT.w / 2), Math.round(view.centerY - PRINT.h / 2 - 8)];
    this.print = [scene.add.image(x, y, this.paper(paintPrint(name, stars))).setOrigin(0).setDepth(OVER + 1), scene.add.image(x + PRINT.photo.x, y + PRINT.photo.y, 'trips-shot').setOrigin(0).setDisplaySize(PRINT.photo.w, PRINT.photo.h).setDepth(OVER + 2)];
    for (const image of this.print) scene.tweens.add({ targets: image, y: { from: image.y + 24, to: image.y }, alpha: { from: 0, to: 1 }, duration: 220, ease: 'Quad.easeOut' });
    this.printed = SHOWN;
    audio.cue(stars > 3 ? 'quest' : 'pop', { volume: 0.1 });
  }

  private dismiss(): void {
    if (this.printed < SHOWN - HOLDS) this.away();
  }

  private away(): void {
    for (const image of this.print) image.destroy();
    this.print = [];
  }

  destroy(): void {
    this.world.scene.input.keyboard?.off('keydown', this.onKey, this);
    if (this.open) this.lower();
  }
}
