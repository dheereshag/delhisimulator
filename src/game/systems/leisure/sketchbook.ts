import type Phaser from 'phaser';
import { pencil } from '../../art/treats/pencil.ts';
import { canvas } from '../../minigames/gym/picture.ts';
import { laughing, sketched } from '../../life/treats/leisure.ts';
import { treatsOf } from '../../life/treats/state.ts';
import { daylight } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { raining } from '../../weather.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { Hands } from '../gali/hands.ts';
import type { World } from '../world.ts';
import { onFoot, pick } from './kit.ts';
import { GARDEN } from './lines.ts';
import { EASELS } from './spots.ts';

interface Subject { id: keyof typeof EASELS; name: string; title: string; when?: (state: SimState) => boolean }

/** What there is to draw, and what he writes under it. */
const SUBJECTS: readonly Subject[] = [
  { id: 'pavilion', name: 'the old pavilion', title: 'THE OLD PAVILION' },
  { id: 'fountain', name: 'the fountain', title: 'FOUNTAIN WITHOUT A BILL' },
  { id: 'pond', name: 'the pond', title: 'DUCKS NOT SITTING STILL' },
  { id: 'club', name: 'the laughing club', title: 'SEVEN MEN AND ONE JOKE', when: laughing },
  { id: 'dome', name: 'the temple in the water', title: 'THE DOME TWICE' },
];
const SIZE = { w: 104, h: 70 } as const;
const PAPER = 'treats-sketch';
const SHOWN = 4;

/** A pencil, a pad, and whatever really was in front of him at that moment. */
export class Sketchbook {
  private readonly world: World;
  private readonly hands: Hands;
  private paper: Phaser.GameObjects.Image | null = null;
  private left = 0;

  constructor(world: World, hands: Hands) {
    [this.world, this.hands] = [world, hands];
    for (const subject of SUBJECTS) {
      world.addSpot({ id: 'sketch-' + subject.id, at: EASELS[subject.id].stand, radius: 13, prompt: () => this.fits(subject) ? `Draw ${subject.name}` : null, use: () => this.look(subject) });
    }
  }

  private fits({ when }: Subject): boolean {
    const { state } = this.world;
    return !this.hands.busy && onFoot(state) && daylight(state.minuteOfDay) > 0.35 && !raining(state.day, state.minuteOfDay) && (!when || when(state));
  }

  /** What the picture shows is what the screen shows, before anything is written over it. */
  private look(subject: Subject): void {
    const { scene } = this.world;
    const { look } = EASELS[subject.id];
    const { scrollX, scrollY, width, height } = scene.cameras.main;
    const x = Math.round(Math.max(0, Math.min(width - SIZE.w, look.x - scrollX - SIZE.w / 2)));
    const y = Math.round(Math.max(0, Math.min(height - SIZE.h, look.y - scrollY - SIZE.h / 2)));
    this.world.speak('', 1);
    this.world.occupy(true);
    scene.renderer.snapshotArea(x, y, SIZE.w, SIZE.h, (seen) => {
      this.world.occupy(false);
      if (scene.scene.isActive() && seen instanceof HTMLImageElement) this.draw(subject, seen);
    });
  }

  private draw({ id, title }: Subject, seen: HTMLImageElement): void {
    const board = document.createElement('canvas');
    [board.width, board.height] = [SIZE.w, SIZE.h];
    const ink = board.getContext('2d')!;
    ink.drawImage(seen, 0, 0, SIZE.w, SIZE.h);
    const pix = pencil(ink.getImageData(0, 0, SIZE.w, SIZE.h).data, SIZE.w, SIZE.h, title);
    this.clear();
    const { scene, player } = this.world;
    this.paper = scene.add.image(Math.round(player.x), Math.round(player.y) + 24, canvas(scene, PAPER, pix)).setOrigin(0.5, 0).setDepth(DEPTH_AIR + 3).setCrop(0, 0, pix.w, 1);
    this.left = Infinity;
    let slips = 0;
    this.hands.start({
      work: { verb: 'balance', seconds: 7 },
      along: (progress, effort) => {
        slips = effort.slips;
        this.paper?.setCrop(0, 0, pix.w, Math.round(6 + (pix.h - 6) * progress));
      },
      done: () => this.finish(id, 1 - Math.min(1, slips * 0.4)),
    });
  }

  private finish(id: string, steady: number): void {
    const { world } = this;
    const before = treatsOf(world.state).garden.sketches.length;
    this.paper?.setCrop();
    this.left = SHOWN;
    world.apply(state => sketched(state, id, steady));
    const { sketches } = treatsOf(world.state).garden;
    world.speak(pick(GARDEN.sketch, world.state.day + sketches.length), 3800);
    if (sketches.length === before) return;
    const all = sketches.length === SUBJECTS.length;
    world.toast(all ? 'The sketchbook is full' : `Page ${sketches.length} of ${SUBJECTS.length}`, { text: all ? 'Five drawings. A stranger on the bench asked whether you teach.' : 'Your sketchbook. Charm goes up a little.', tone: all ? 'gold' : undefined, icon: 'tr-pencil' });
  }

  update(dt: number): void {
    if (!this.paper) return;
    // He walked off in the middle of it.
    if (this.left === Infinity && !this.hands.busy) return this.clear();
    if ((this.left -= dt) <= 0) this.clear();
  }

  private clear(): void {
    this.paper?.destroy();
    this.paper = null;
  }

  destroy(): void {
    this.clear();
  }
}
