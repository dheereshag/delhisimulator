import type Phaser from 'phaser';
import { floorThings, parcels, pictures } from '../../art/furniture.ts';
import { rupees } from '../../format.ts';
import { benefits, isItem, itemOf, ROOMS, roomStage, type ItemId } from '../../life/flat.ts';
import { anythingDue, arrive, unpack } from '../../life/flat/shop.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { Hands } from '../gali/hands.ts';
import { Bystander } from '../gig/bystander.ts';
import type { Point, Spot, World } from '../world.ts';
import type { Dirt } from './dirt.ts';
import { COURIERS, FIRST_WORDS, pick, PUT_BACK } from './lines.ts';
import type { Layout } from './layout.ts';

type Image = Phaser.GameObjects.Image;

/** Box he can hide behind, box he can see over, box that fits under an arm. */
const sizeOf = (id: string): 'small' | 'medium' | 'large' => {
  const price = isItem(id) ? itemOf(id).price : 0;
  return price >= 4000 ? 'large' : price >= 500 ? 'medium' : 'small';
};

/** Milliseconds the thing hangs in the air, being new, and is on its way to its place. */
const [ADMIRED, FLIGHT] = [620, 420];
const UNPACK_NEAR = 30;
/** This much of the floor belongs to the door, even with both arms full. */
const DOORWAY = 16;

/** From the courier to the moment it stands in the room. */
export class Delivery {
  private boxes: Image[] = [];
  private readonly spots: Spot[] = [];
  private carried: Image | null = null;
  private courier: Bystander | null = null;
  private busy = false;

  constructor(
    private readonly world: World, private readonly layout: Layout, private readonly hands: Hands, private readonly dirt: Dirt,
    /** Shows what he owns now, and gives back the picture of the newest thing if it has one of its own. */
    private readonly settled: (id: ItemId) => Image | undefined,
  ) {
    for (const [key, sprite] of Object.entries(parcels)) registerSprite(world.scene, key, sprite);
    registerSprite(world.scene, 'flat-gnome', floorThings.gnome);
    this.spots.push(
      world.addSpot({ id: 'parcel', at: layout.doorstep[0], radius: 18, first: true, prompt: () => this.waiting && !this.carried ? 'Pick up the parcel' : null, use: () => this.lift() }),
      world.addSpot({ id: 'unpack', at: this.clearing, radius: UNPACK_NEAR, prompt: () => this.carried && !this.busy ? 'Open the box' : null, use: () => this.open() }),
    );
  }

  private get waiting(): number {
    return this.world.state.life.flat.boxes.length;
  }

  private get middle(): Point {
    const { x, y, w, h } = this.layout.floor;
    return { x: x + w * 0.55, y: y + h * 0.58 };
  }

  /** Wherever he is standing in the room, so that nothing else in it answers to full hands. */
  private get clearing(): Point {
    const { world: { player }, layout: { floor }, middle } = this;
    const inside = (): boolean => player.x > floor.x && player.x < floor.x + floor.w && player.y > floor.y && player.y < floor.y + floor.h - DOORWAY;
    return { get x() { return inside() ? player.x : middle.x; }, get y() { return inside() ? player.y : middle.y; } };
  }

  /** Boxes on the doorstep, minus the one in his arms. */
  refresh(): void {
    for (const box of this.boxes) box.destroy();
    const { boxes } = this.world.state.life.flat;
    this.boxes = boxes.slice(this.carried ? 1 : 0, this.layout.doorstep.length + 1).map(({ id }, i) => {
      const { x, y } = this.layout.doorstep[i % this.layout.doorstep.length];
      return this.world.scene.add.image(x, y, 'parcel-' + sizeOf(id), 0).setOrigin(0.5, 1).setDepth(y);
    });
    this.remind();
  }

  private remind(): void {
    const [first] = this.world.state.life.flat.boxes;
    this.world.track('parcel', first && isItem(first.id) ? {
      title: this.waiting > 1 ? `${this.waiting} parcels at your door` : 'A parcel at your door', detail: this.carried ? 'Carry it in and open it' : itemOf(first.id).label,
      icon: 'parcel', target: this.carried ? this.middle : this.layout.doorstep[0], order: 16,
    } : null);
  }

  // --- Arriving ---

  time(): void {
    if (!anythingDue(this.world.state) || this.world.state.phase !== 'exploring') return;
    const { state, boxes, fitted, late } = arrive(this.world.state);
    this.world.apply(() => state);
    if (boxes.length) this.announce(boxes);
    for (const id of fitted) this.fit(id);
    for (const { id, back } of late) {
      this.world.toast('Your parcel is seeing the city', { text: `${itemOf(id).label} comes tomorrow. ${rupees(back)} back for the wait.`, icon: 'parcel' });
    }
  }

  private announce(boxes: ItemId[]): void {
    const { world } = this;
    const here = world.state.zone === 'room' || world.state.zone === 'corridor';
    world.audio.cue('bell', { volume: here ? 0.14 : 0.05 });
    const names = boxes.map(id => itemOf(id).label).join(', ');
    world.toast(boxes.length > 1 ? `${boxes.length} parcels are here` : 'Your parcel is here', { text: `${names}. ${here ? 'Outside your door.' : 'It is waiting outside your door.'}`, tone: 'gold', icon: 'parcel' });
    this.refresh();
    if (here) this.knock();
  }

  private knock(): void {
    if (this.courier?.sprite.active) return;
    const { x, y } = this.layout.doorstep[0];
    this.courier = new Bystander(this.world, 'lad', { x: x + 22, y: y + 6 });
    this.world.shout(COURIERS[this.world.state.day % COURIERS.length], this.courier.sprite, 'Courier', 4200);
    this.courier.leave(5200);
  }

  /** The boy from Motor Works needs no box and no address. He knows the scooter. */
  private fit(id: ItemId): void {
    const { world } = this;
    const { state, scooter } = world;
    world.audio.cue('clank', { volume: 0.12 });
    world.toast(`${itemOf(id).label}, fitted`, { text: benefits(id).join('. ') + '.', tone: 'good', icon: 'parcel' });
    if (state.riding || state.pushing) return world.dress();
    if (state.life.garage.current !== 'scooter') return;
    world.park(scooter.x, scooter.y);
    this.dirt.puff(scooter.x, scooter.y, 10);
  }

  // --- Carrying ---

  private lift(): void {
    const { world } = this;
    const { id } = world.state.life.flat.boxes[0];
    this.carried = world.scene.add.image(0, 0, 'parcel-' + sizeOf(id), 0).setOrigin(0.5, 1);
    world.audio.cue('grunt', { volume: sizeOf(id) === 'large' ? 0.1 : 0 });
    if (sizeOf(id) === 'large') world.speak('Lift with the knees. These are not the knees for it.', 2200);
    this.refresh();
    this.hold();
  }

  private hold(): void {
    const { x, y } = this.world.player;
    this.carried!.setPosition(Math.round(x), Math.round(y) - 6).setDepth(y + 1);
  }

  /** Nobody takes a fridge to work. */
  private putBack(): void {
    if (this.world.free) this.world.speak(pick(PUT_BACK), 2600);
    this.carried?.destroy();
    this.carried = null;
    this.refresh();
  }

  update(dt: number): void {
    this.courier?.update(dt);
    if (!this.carried || this.busy) return;
    const { zone, riding, phase } = this.world.state;
    if (riding || phase !== 'exploring' || (zone !== 'room' && zone !== 'corridor')) return this.putBack();
    this.hold();
  }

  // --- Unpacking ---

  private open(): void {
    const box = this.carried!;
    this.busy = true;
    const { x, y } = this.world.player;
    box.setPosition(x + (x > this.middle.x ? -16 : 16), y + 2).setDepth(y + 2);
    this.hands.start({
      work: { verb: 'hold', seconds: 0.9 },
      along: (progress) => {
        box.setAngle(Math.sin(progress * 40) * 3);
        if (Math.random() < 0.12) this.world.audio.cue('crunch', { volume: 0.05, rate: 1.5 });
      },
      done: () => this.burst(box),
    });
  }

  /** He let go and walked off: the box stays in his arms, and so does the question. */
  settle(): void {
    if (this.busy && !this.hands.busy && this.carried) {
      this.carried.setAngle(0);
      this.busy = false;
    }
  }

  private burst(box: Image): void {
    const { world } = this;
    const opened = unpack(world.state);
    this.carried = null;
    if (!opened) return void box.destroy();
    world.occupy(true);
    world.audio.cue('burst', { volume: 0.1, rate: 1.4 });
    this.dirt.scraps(box.x, box.y - 6);
    const picture = this.picture(opened.wrong ? 'flat-gnome' : opened.id, box);
    box.destroy();
    const { scene } = world;
    scene.tweens.add({ targets: picture, y: picture.y - 26, scale: { from: 0.3, to: 1 }, duration: 260, ease: 'Back.easeOut' });
    scene.time.delayedCall(ADMIRED, () => opened.wrong ? this.sendBack(picture, opened.id, opened.back) : this.deliver(picture, opened.id));
  }

  /** The box is empty now, whatever has happened since he opened it. */
  private takeOut(): void {
    this.world.apply(state => unpack(state)?.state ?? state);
  }

  private picture(id: ItemId | 'flat-gnome', { x, y }: Point): Image {
    const key = id === 'flat-gnome' ? id : 'flat-picture-' + id;
    if (id !== 'flat-gnome') registerSprite(this.world.scene, key, pictures[id]());
    return this.world.scene.add.image(x, y - 4, key, 0).setDepth(DEPTH_AIR);
  }

  private deliver(picture: Image, id: ItemId): void {
    const { world } = this;
    const goal = this.goalOf(id);
    world.scene.tweens.add({
      targets: picture, x: goal.x, y: goal.y, duration: FLIGHT, ease: 'Quad.easeIn',
      onComplete: () => {
        picture.destroy();
        const before = roomStage(world.state);
        this.takeOut();
        this.land(this.settled(id), goal, id);
        if (roomStage(world.state) > before) this.showMum();
      },
    });
  }

  /** Where it is going to stand or hang, or near enough. */
  private goalOf(id: ItemId): Point {
    const place = (this.layout.places as Partial<Record<ItemId, Point>>)[id];
    if (place) return { x: place.x, y: place.y - 8 };
    const { x, y, w } = this.layout.wall;
    if (itemOf(id).slot === 'wall') return { x: x + w / 2, y: y + 14 };
    if (id === 'lamp' || id === 'pc' || id === 'desk') return this.layout.lamp;
    const prop = this.world.prop(({ shade: 'tubelight', mattress: 'bed', wardrobe: 'wardrobe' } as Partial<Record<ItemId, string>>)[id] ?? (itemOf(id).slot === 'curtains' ? 'curtains' : itemOf(id).slot === 'sheet' ? 'bed' : 'kitchen'));
    return prop ? { x: prop.x, y: prop.y - 8 } : this.middle;
  }

  private land(image: Image | undefined, goal: Point, id: ItemId): void {
    const { world } = this;
    const heavy = itemOf(id).price >= 1500;
    world.occupy(false);
    this.busy = false;
    this.refresh();
    world.audio.cue(heavy ? 'clank' : 'pop', { volume: 0.14, rate: heavy ? 0.7 : 1 });
    world.audio.cue('level-up', { volume: 0.05, rate: 1.3 });
    if (heavy) world.scene.cameras.main.shake(130, 0.003);
    this.dirt.puff(goal.x, goal.y + 8, heavy ? 16 : 8);
    if (image) {
      const { y } = image;
      world.scene.tweens.add({ targets: image, y: { from: y - 9, to: y }, duration: 520, ease: 'Bounce.easeOut' });
    }
    world.toast(itemOf(id).label, { text: benefits(id).join('. ') + '.', tone: 'good', icon: 'parcel' });
    world.speak(FIRST_WORDS[id] ?? 'There. As if it had always been there.', 3600);
  }

  /** The room has turned into something else, and she is the first to be sent a picture. */
  private showMum(): void {
    const { world } = this;
    const { name, mum } = ROOMS[roomStage(world.state)];
    world.scene.time.delayedCall(3900, () => {
      world.audio.cue('level-up', { volume: 0.08 });
      world.toast(name, { text: 'That is what the room is now. You have sent your mother a picture.', tone: 'gold', icon: 'furniture' });
      world.shout(mum, world.player, 'Mum, on the phone', 5200);
    });
  }

  private sendBack(gnome: Image, id: ItemId, back: number): void {
    const { world } = this;
    const { y } = world.player;
    world.speak('This is a garden gnome. I do not have a garden.', 3200);
    // Down where the words do not cover him, and glad to be out
    world.scene.tweens.chain({ targets: gnome, tweens: [
      { y: y - 7, duration: 240, ease: 'Quad.easeIn' },
      { y: y - 14, duration: 150, yoyo: true, repeat: 4, ease: 'Quad.easeOut' },
    ] });
    world.scene.tweens.add({ targets: gnome, alpha: 0, scale: 0.4, delay: 2300, duration: 260, onComplete: () => gnome.destroy() });
    world.scene.time.delayedCall(2300, () => {
      this.takeOut();
      world.occupy(false);
      this.busy = false;
      this.refresh();
      world.toast('The gnome goes back to Neeta', { text: `Your ${itemOf(id).label.toLowerCase()} comes tomorrow. ${rupees(back)} back, with apologies.`, icon: 'parcel' });
    });
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
    this.courier?.destroy();
  }
}
