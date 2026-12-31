import type Phaser from 'phaser';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { furniture } from '../../art/enclave/furniture.ts';
import { DROP, ROOM, roomSheets } from '../../art/enclave/rooms.ts';
import { doorAt, place, type FrontId } from '../../art/enclave/plan.ts';
import { things } from '../../art/enclave/things.ts';
import { enclaveOf, patchEnclave, type RoomId } from '../../life/enclave.ts';
import { formatClock } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { stageAt, STAGES } from '../../places.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_AIR } from '../depth.ts';
import { Clutter } from '../garage/props.ts';
import type { Point, World } from '../world.ts';
import { CAST } from './cast.ts';
import { ENCLAVE_ATLAS, Figure } from './figure.ts';
import { INSIDE, type RoomPlan } from './roomPlans.ts';
import type { Talk } from './talk.ts';

const FURNITURE = 'enclave-furniture';
const FADE = 180;
const [LEFT, TOP] = STAGES.hall.rect;
export const inRoom = ({ x, y }: Point): Point => ({ x: LEFT + x, y: TOP + DROP + y });
const DOOR: Point = { x: ROOM.door, y: ROOM.bottom - 6 };

/** Something in a room that E works on, besides the people. */
export interface Fixture { room: RoomId; id: string; at: Point; radius?: number; prompt: (state: SimState) => string | null; use: () => void }

/** Eight interiors, one stage, and somebody who dresses it while the lights are down. */
export class Rooms {
  private readonly clutter: Clutter;
  private readonly figures: Figure[] = [];
  private readonly marks: { figure: Figure; image: Phaser.GameObjects.Image }[] = [];
  private readonly fixtures: Fixture[] = [];
  /** Who was here when the room was dressed. */
  private guests = '';
  private moving = false;
  private here: RoomId | null = null;

  constructor(private readonly world: World, private readonly talk: Talk) {
    this.clutter = new Clutter(world);
    registerAtlas(world.scene, FURNITURE, furniture, 512);
    for (const [id, plan] of Object.entries(INSIDE) as [RoomId, RoomPlan][]) if (plan.front) this.hangDoor(id, plan.front);
  }

  get room(): RoomId | null { return this.here; }

  /** Somewhere in the room, for things that speak without being anybody. */
  readonly spotAt = inRoom;

  add(...fixtures: Fixture[]): void {
    this.fixtures.push(...fixtures);
  }

  // --- Doors ---

  private hangDoor(id: RoomId, front: FrontId): void {
    this.world.addSpot({ id: 'enclave-door-' + id, at: place(doorAt(front)), radius: 18, prompt: () => this.world.state.riding || this.moving ? null : this.plate(id), use: () => this.knock(id) });
  }

  private isOpen(id: RoomId): boolean {
    const { hours: [from, to], when } = INSIDE[id];
    const { state } = this.world;
    return (state.minuteOfDay >= from && state.minuteOfDay < to) || (when?.(state) ?? false);
  }

  private plate(id: RoomId): string {
    const { name, hours: [from] } = INSIDE[id];
    return this.isOpen(id) ? `Go in · ${name}` : `${name} · opens at ${formatClock(from)}`;
  }

  private knock(id: RoomId): void {
    const { closed, bars } = INSIDE[id];
    if (!this.isOpen(id)) return this.world.speak(closed);
    const barred = bars?.(this.world.state);
    if (barred) return this.world.speak(barred, 4200);
    this.enter(id);
  }

  enter(id: RoomId): void {
    this.through(() => {
      this.world.apply(state => patchEnclave(state, { room: id }));
      this.dress(id);
      this.world.teleport(inRoom(DOOR).x, inRoom(DOOR).y - 4);
    });
  }

  leave(): void {
    if (!this.here) return;
    const { up } = INSIDE[this.here];
    if (up) this.enter(up);
    else this.leaveEntirely();
  }

  /** Down whatever stairs there are, and out on to the avenue. */
  leaveEntirely(): void {
    if (!this.here) return;
    const { up, front = INSIDE[up!].front } = INSIDE[this.here];
    this.through(() => {
      this.empty();
      this.world.apply(state => patchEnclave(state, { room: null }));
      const { x, y } = place(doorAt(front!));
      this.world.teleport(x, y + 4);
    });
  }

  private through(change: () => void): void {
    if (this.moving) return;
    this.moving = true;
    const { scene } = this.world;
    this.world.dismount();
    this.world.occupy(true);
    this.world.audio.play('doorOpen');
    scene.cameras.main.fadeOut(FADE, 12, 10, 8);
    scene.time.delayedCall(FADE + 20, () => {
      change();
      scene.cameras.main.fadeIn(FADE, 12, 10, 8);
      this.world.occupy(false);
      this.moving = false;
    });
  }

  /** A game saved indoors opens indoors. One saved anywhere else has forgotten the room. */
  resume(inTheHall: boolean): void {
    const { room } = enclaveOf(this.world.state);
    if (!room) return;
    if (inTheHall) this.dress(room);
    else this.world.apply(state => patchEnclave(state, { room: null }));
  }

  // --- Dressing ---

  private empty(): void {
    this.clutter.clear();
    for (const figure of this.figures.splice(0)) figure.destroy();
    this.marks.length = 0;
    this.here = null;
  }

  /** Dresses the room again, for whoever has come or gone. */
  refresh(): void {
    if (this.here) this.dress(this.here);
  }

  private guestsOf(id: RoomId): string {
    return INSIDE[id].people.filter(({ when }) => when?.(this.world.state) ?? true).map(({ who }) => who).join();
  }

  /** People arrive for a sale or an evening while he is already standing there. */
  settle(): void {
    if (this.here && this.world.free && !this.abandoned && this.guests !== this.guestsOf(this.here)) this.refresh();
  }

  private dress(id: RoomId): void {
    this.empty();
    this.here = id;
    this.guests = this.guestsOf(id);
    const { scene, state } = this.world;
    const plan = INSIDE[id];
    const look = id === 'rooftop' && (state.minuteOfDay >= 1130 || state.minuteOfDay < 300) ? 'rooftop-night' : id;
    registerSprite(scene, 'enclave-room-' + look, roomSheets[look]);
    this.clutter.image(scene.add.image(LEFT, TOP, 'enclave-room-' + look, 0).setOrigin(0).setDepth(1));
    this.walls();
    for (const [thing, x, y, solid] of plan.things) this.stand(thing, x, y, solid);
    for (const { who, x, y, pose, face, when } of plan.people) if (when?.(state) ?? true) this.seat(who, x, y, pose, face);
    for (const fixture of this.fixtures) if (fixture.room === id) this.fix(fixture);
    this.clutter.spot({ id: 'enclave-out', at: inRoom(DOOR), radius: 14, prompt: plan.up ? 'Take the lift down' : 'Go out', use: () => this.leave() });
  }

  private walls(): void {
    const { left, right, floor, bottom, top } = ROOM;
    const { x, y } = inRoom({ x: left, y: top });
    const w = right - left;
    for (const rect of [[x, y, w, floor - top + 4], [x - 10, y, 10, bottom - top + 10], [x + w, y, 10, bottom - top + 10], [x, y + bottom - top, w, 10]] as const) this.clutter.wall(rect[0], rect[1], rect[2], rect[3]);
  }

  private stand(thing: string, x: number, y: number, solid = true): void {
    const at = inRoom({ x, y });
    const { scene } = this.world;
    const image = this.clutter.image(scene.add.image(at.x, at.y, thing in furniture ? FURNITURE : ENCLAVE_ATLAS, thing + ':0').setOrigin(0.5, 1).setDepth(solid ? at.y : 1.5));
    const { w } = furniture[thing] ?? things[thing];
    if (solid) this.clutter.wall(at.x - w / 2 + 2, at.y - 9, w - 4, 9);
    if (solid) this.world.shadow(image, true);
  }

  private seat(who: RoomPlan['people'][number]['who'], x: number, y: number, pose: number | undefined, face: RoomPlan['people'][number]['face']): void {
    const { name } = CAST[who];
    const figure = new Figure(this.world, who, inRoom({ x, y })).stand(pose ?? null, face ?? 'down');
    this.figures.push(figure);
    this.clutter.spot({
      id: 'enclave-in-' + who, at: figure.at, radius: 34, speaker: name, prompt: () => this.talk.hands.busy ? null : `Talk to ${name.split(',')[0]}`,
      use: () => this.talk.to(who, { name, at: figure.at }),
    });
    this.marks.push({ figure, image: this.clutter.image(this.world.scene.add.image(figure.at.x, figure.at.y - 25, ENCLAVE_ATLAS, 'mark:0').setOrigin(0.5, 1).setDepth(DEPTH_AIR + 1)) });
  }

  private fix({ id, at, radius = 24, prompt, use }: Fixture): void {
    this.clutter.spot({ id: 'enclave-' + id, at: inRoom(at), radius, prompt: () => this.talk.hands.busy ? null : prompt(this.world.state), use });
  }

  find(who: string): Phaser.GameObjects.Image | null {
    return this.figures.find(figure => figure.who === who)?.at ?? null;
  }

  /** Somebody carried him out, or he fainted, and the room does not know it yet. */
  private get abandoned(): boolean {
    const { x, y } = this.world.player;
    return !this.moving && stageAt(x, y) !== 'hall';
  }

  private forget(): void {
    this.empty();
    this.world.apply(state => patchEnclave(state, { room: null }));
  }

  update(dt: number): void {
    if (!this.here) return;
    if (this.abandoned) return this.forget();
    for (const figure of this.figures) {
      figure.update(dt);
      const { player } = this.world;
      if (Math.hypot(player.x - figure.at.x, player.y - figure.at.y) < 60) figure.lookAt(player);
    }
    for (const { figure, image } of this.marks) image.setVisible(this.talk.waiting(figure.who as Parameters<Talk['waiting']>[0]));
  }
}
