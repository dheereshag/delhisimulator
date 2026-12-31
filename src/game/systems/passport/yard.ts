import type Phaser from 'phaser';
import type { Piece } from '../../art/landmarks/kit.ts';
import { AT, PLOT, YARD } from '../../art/passport/plan.ts';
import { reformedSign, yard } from '../../art/passport/yard.ts';
import { PASSPORT_ATLAS } from '../../art/passport.ts';
import { reformed } from '../../life/papers/complaints.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Spot, World } from '../world.ts';
import { Cell } from './cell.ts';
import { Gate } from './gate.ts';
import { Kiosk } from './kiosk.ts';
import { registerPeople, thing } from './people.ts';
import { Records } from './records.ts';

type PieceId = keyof typeof yard;

/** The plot behind the trees, where everybody in the city has been once and says so. */
export class Yard {
  readonly gate: Gate;
  private readonly kiosk: Kiosk;
  private readonly records: Records;
  private readonly cell: Cell;
  private readonly door: Spot;
  private readonly lit: Phaser.GameObjects.Image[] = [];
  private readonly walls: Phaser.Physics.Arcade.StaticBody[] = [];
  private board: Phaser.GameObjects.Image | null = null;

  constructor(private readonly world: World, enterHall: () => void, enterWorldwide: () => void) {
    registerPeople(world);
    world.scene.add.image(PLOT[0], PLOT[1], PASSPORT_ATLAS, 'ground:0').setOrigin(0).setDepth(1.4);
    for (const id of Object.keys(yard) as PieceId[]) this.build(id);
    this.gate = new Gate(world, enterHall);
    this.kiosk = new Kiosk(world);
    this.records = new Records(world);
    this.cell = new Cell(world);
    this.door = world.addSpot({ id: 'permit:worldwide', at: AT.worldwide, radius: 16, prompt: 'Worldwide Visa Lounge', use: enterWorldwide });
    this.time();
  }

  private build(id: PieceId): void {
    const { world } = this;
    const { x, y } = YARD[id];
    const piece: Piece = yard[id];
    const image = thing(world, id, { x, y });
    if (piece.shade) world.shadow(image);
    if (piece.lit) this.lit.push(world.scene.add.image(x, y, PASSPORT_ATLAS, id + ':lit:0').setOrigin(0.5, 1).setDepth(DEPTH_GLOW).setAlpha(0));
    for (const [dx, dy, w, h] of piece.solid ?? []) this.walls.push(world.addWall([x + dx, y + dy, w, h]));
    for (const { x: dx, y: dy, scale, tint } of piece.lamps ?? []) world.glow(x + dx, y + dy, scale, { tint });
  }

  time(): void {
    for (const part of [this.gate, this.kiosk, this.records, this.cell]) part.time();
    if (this.board || !reformed(this.world.state)) return;
    const { scene } = this.world;
    registerSprite(scene, 'passport-reformed', reformedSign);
    this.board = scene.add.image(AT.gate.x + 47, AT.gate.y - 29, 'passport-reformed').setOrigin(0.5, 1).setDepth(AT.gate.y - 2);
  }

  light(day: number): void {
    const night = Math.min(1, (1 - day) * 1.4);
    for (const image of this.lit) image.setAlpha(night);
    this.kiosk.light(night);
  }

  update(dt: number): void {
    this.gate.update(dt);
    this.records.update(dt);
  }

  destroy(): void {
    for (const part of [this.gate, this.kiosk, this.records, this.cell]) part.destroy();
    this.world.removeSpot(this.door);
    for (const body of this.walls) this.world.removeWall(body);
  }
}
