import { showrooms } from '../../art/showroom.ts';
import { mountedSheet, RIDE_POSES, RIDER_HEADINGS } from '../../art/rider.ts';
import { CAR_HEADINGS, carSheet } from '../../art/garage/cars.ts';
import { MOUNTS } from '../../art/garage/bikes.ts';
import { sitterOf } from '../../art/garage/sheets.ts';
import { signature } from '../../art/hero.ts';
import { headingFrame } from '../../art/voxel.ts';
import { rupees } from '../../format.ts';
import { figureOf } from '../../life/body.ts';
import { dressedUp } from '../../life/enclave/wardrobe.ts';
import { did, everDid } from '../../life/garage.ts';
import { isElectric, modelOf, paintOf } from '../../life/garage/catalogue.ts';
import { ROOMS, type Room, type RoomId } from '../../life/garage/rooms.ts';
import { exShowroom, salesSheet } from '../../life/garage/sheet.ts';
import { presence } from '../../life/impression.ts';
import { STAGES } from '../../places.ts';
import { drawnSheet, registerSprite } from '../../textures.ts';
import { centred } from '../../view.ts';
import { dayRoll } from '../../weather.ts';
import type { Point, World } from '../world.ts';
import type { Desk } from './desk.ts';
import { face, SELLERS, stand, type Seller } from './people.ts';
import { Clutter, Standing } from './props.ts';

export interface Errand { room: RoomId; model: Room['stands'][number]['model']; paint: number }

export interface Plans {
  leave: () => void;
  /** Off to the road with somebody else’s keys. */
  drive: (errand: Errand) => void;
  sold: (key: string, room: RoomId) => void;
}

type Display = Room['stands'][number] & Point & { paint: number; body: Standing };

const [LEFT, TOP, WIDE] = STAGES.showroom.rect;
/** The formal shirt, and at most one of the three smells. Below this Cyrus sees nobody. */
const NOTICED = 0.3;
const NEAR = 46;

/** One showroom with its people in it. There is one stage, and it is dressed again for each of them. */
export class Showroom {
  private readonly clutter: Clutter;
  private readonly room: Room;
  private readonly seller: Seller;
  private readonly at: (x: number, y: number) => Point;
  private readonly displays: Display[];
  private readonly staff: Phaser.GameObjects.Image[] = [];
  private near: Display | null = null;
  private sitting = false;

  constructor(private readonly world: World, readonly id: RoomId, private readonly desk: Desk, private readonly plans: Plans) {
    this.clutter = new Clutter(world);
    this.room = ROOMS[id];
    this.seller = SELLERS[id];
    const left = LEFT + (WIDE - this.room.width) / 2;
    this.at = (x, y) => ({ x: left + x, y: TOP + y });
    this.paint();
    this.displays = this.room.stands.map(one => this.display(one));
    this.people();
    const door = this.at(this.room.door, 292);
    this.clutter.spot({ id: 'showroom-door', prompt: 'Leave', radius: 24, at: door, use: () => this.leave() });
  }

  /** Where he stands when he has come in. */
  get mat(): Point {
    return this.at(this.room.door, 272);
  }

  private paint(): void {
    const { scene } = this.world;
    const { width, wall } = this.room;
    registerSprite(scene, `showroom-${this.id}`, showrooms[this.id]);
    const { x, y } = this.at(0, 0);
    this.clutter.image(scene.add.image(x, y, `showroom-${this.id}`).setOrigin(0).setDepth(0.8));
    this.clutter.wall(x, y, width, wall + 6);
    this.clutter.wall(x - 8, y, 8, 300);
    this.clutter.wall(x + width, y, 8, 300);
    this.clutter.wall(x, y + 297, width, 8);
    const { desk } = this.room;
    this.clutter.wall(x + desk.x - 44, y + desk.y - 14, 88, 14);
  }

  private display(one: Room['stands'][number]): Display {
    const place = this.at(one.x, one.y);
    const body = new Standing(this.world, one.model, 0, place, one.heading);
    this.clutter.image(body.image);
    const wide = modelOf(one.model).wheels === 4 ? 52 : 24;
    this.clutter.wall(place.x - wide / 2, place.y - 7, wide, 12);
    const display = { ...one, ...place, paint: 0, body };
    const { name } = modelOf(one.model);
    this.clutter.spot({ id: `stand-${one.model}`, prompt: name, radius: wide / 2 + 20, at: place, speaker: this.seller.name, use: () => this.look(display) });
    return display;
  }

  private people(): void {
    const { seller, id } = this;
    const boss = this.clutter.image(stand(this.world, seller.person, this.at(this.room.seller.x, this.room.seller.y)));
    this.staff.push(boss);
    this.clutter.spot({ id: `seller-${id}`, prompt: `Talk to ${seller.name}`, radius: 24, at: boss, speaker: seller.name, use: () => this.talk() });
    if (id === 'electric') this.helper('joseph', 'Joseph', 196, 188, () => this.joseph());
    if (id === 'marble') this.helper('devendra', 'Devendra', this.room.door - 40, 284, () => this.devendra());
  }

  private helper(person: 'joseph' | 'devendra', name: string, x: number, y: number, use: () => void): void {
    const image = this.clutter.image(stand(this.world, person, this.at(x, y)));
    this.staff.push(image);
    this.clutter.spot({ id: person, prompt: `Talk to ${name}`, radius: 22, at: image, speaker: name, use });
  }

  /** Clothes, a wash and the way he stands. Everywhere else his money is enough. */
  private get noticed(): boolean {
    const { state } = this.world;
    return this.id !== 'marble' || (dressedUp(state) && presence(state) >= NOTICED);
  }

  greet(): void {
    const [boss] = this.staff;
    if (this.noticed) return this.world.shout(this.seller.hello, boss, this.seller.name, 6000);
    this.world.speak('He looked at me the way you look at the weather in another city.', 4200);
  }

  /** The stage is as wide as the widest of them. The camera need not know. */
  private frame(): void {
    const { main } = this.world.scene.cameras;
    const { x, y } = this.at(0, 0);
    const { width } = this.room;
    const bounds = centred([x, y, width, 300], main.width, main.height);
    if (main.getBounds().width !== bounds[2]) main.setBounds(...bounds);
  }

  update(dt: number): void {
    const { player } = this.world;
    this.frame();
    for (const one of this.staff) if (Math.hypot(player.x - one.x, player.y - one.y) < 130 && (this.noticed || one !== this.staff[0])) face(one, player);
    if (!this.sitting && this.near && this.world.state.menu) this.near.body.spin(dt * 0.55);
    if (!this.world.free) return;
    const near = this.displays.find(one => Math.hypot(player.x - one.x, player.y - one.y) < NEAR) ?? null;
    if (near && near !== this.near && !everDid(this.world.state, `seen:${near.model}`)) this.introduce(near);
    this.near = near;
  }

  private introduce({ model }: Display): void {
    this.world.apply(state => did(state, `seen:${model}`));
    const { name, character } = modelOf(model);
    this.world.shout(`The ${name}. ${character}`, this.staff[0], this.seller.name, 4200);
  }

  private leave(): void {
    if (this.noticed) this.world.shout(this.seller.leave, this.staff[0], this.seller.name, 2600);
    this.plans.leave();
  }

  private talk(): void {
    if (!this.noticed) return this.world.speak('I said good afternoon. He adjusted a flower.', 3200);
    if (this.desk.offended(this.id)) return this.world.speak('"You walked out like a film star. Come back tomorrow like a customer."', 3600);
    this.world.speak('"Stand next to the one you cannot stop looking at. Then we will talk about the ones you can afford."', 4600);
  }

  private devendra(): void {
    const { world } = this;
    if (this.noticed) return world.speak('"Now he sees you, sir. It is the collar. It has always been the collar."', 4200);
    world.speak('"The formal shirt, sir, a bath, and something for the breath. He looks at the collar first, then the shoes. I have worn this uniform fourteen years and he does not know my name. It is Devendra."', 6500);
  }

  /** The mechanic has no targets, so he has no brochure either. */
  private joseph(): void {
    const model = this.near && isElectric(this.near.model) ? this.near.model : 'lunchbox';
    const { name, tank, per100 } = modelOf(model);
    const brochure = Math.round(tank / per100 * 100);
    this.world.speak(`"The ${name}? ${brochure} kilometres in the brochure. ${Math.round(brochure * 0.78)} on this road, with you on it. In May, less. Plug it in when you eat and you will never think about it."`, 6500);
  }

  // --- Looking at one of them ---

  private look(display: Display): void {
    const { model, paint } = display;
    if (!this.noticed) return this.world.speak('There is a rope, and there is the way he moved the rope.', 3400);
    const { name, wheels, paints } = modelOf(model);
    const next = paintOf(model, (paint + 1) % paints.length);
    const offended = this.desk.offended(this.id);
    this.world.menu({
      title: `${name}, ${paintOf(model, paint).name}. ${rupees(exShowroom(model))} says the card on the ${wheels === 4 ? 'windscreen' : 'handlebar'}. The card does not say everything.`,
      options: [
        { id: 'sit', label: wheels === 4 ? 'Sit in it' : 'Sit on it', icon: 'key' },
        { id: 'paint', label: `See it in ${next.name}`, icon: 'paintpot', disabled: paints.length < 2 },
        { id: 'drive', label: 'Take it out on the road', icon: 'wheel' },
        { id: 'price', label: offended ? `${this.seller.name} is not speaking to you today` : 'Ask for the price sheet', icon: 'pricetag', disabled: offended },
      ],
    }, id => this.choose(display, id), { cancel: 'Keep walking round' });
  }

  private choose(display: Display, id: string): void {
    const { model, paint } = display;
    if (id === 'sit') return this.sit(display);
    if (id === 'price') return this.price(display);
    if (id === 'drive') return this.plans.drive({ room: this.id, model, paint });
    display.paint = (paint + 1) % modelOf(model).paints.length;
    display.body.repaint(display.paint);
    this.world.audio.cue('pop', { volume: 0.07 });
    this.look(display);
  }

  /** His own back in the seat, which has sold more vehicles than any brochure. */
  private sit(display: Display): void {
    const { world } = this;
    this.sitting = true;
    world.player.setVisible(false);
    const { texture, frame } = this.seated(display);
    display.body.image.setTexture(texture, frame);
    world.audio.play(modelOf(display.model).wheels === 4 ? 'doorClose' : 'switch');
    this.seatMenu(display, SEATS[modelOf(display.model).comfort - 1]);
  }

  private seated({ model, paint, heading }: Display): { texture: string; frame: number } {
    const { scene, state } = this.world;
    const figure = figureOf(state);
    const texture = `seated-${model}-${paint}-${figure.outfit}-${signature(figure)}`;
    const { color } = paintOf(model, paint);
    const car = modelOf(model).wheels === 4;
    drawnSheet(scene, texture, () => car ? carSheet(model, { paint: color, driver: sitterOf(figure) }, ['level']) : mountedSheet(MOUNTS[model]!, color, figure, { helmet: false }));
    const row = car ? 0 : RIDE_POSES.indexOf('foot-down');
    const headings = car ? CAR_HEADINGS : RIDER_HEADINGS;
    return { texture, frame: row * headings + headingFrame(heading, headings) };
  }

  private seatMenu(display: Display, title: string): void {
    const { world } = this;
    const { name, flaw, status, wheels } = modelOf(display.model);
    world.menu({ title, options: [{ id: 'horn', label: 'Sound the horn', icon: 'hooter' }, { id: 'think', label: 'Imagine it is yours', icon: 'key' }] }, id => {
      if (id === 'horn') {
        world.audio.beep(wheels === 4 ? 1.05 - 0.07 * status : 1.45);
        this.staff[0].setY(this.staff[0].y - 3);
        world.scene.time.delayedCall(120, () => this.staff[0].active && this.staff[0].setY(this.staff[0].y + 3));
        return this.seatMenu(display, `The ${name} clears its throat. Everybody in the showroom pretends that is normal.`);
      }
      this.seatMenu(display, `Morning. The lane. Somebody says: is that yours? You say: yes. Then you remember the other thing. ${flaw}`);
    }, { cancel: wheels === 4 ? 'Get out' : 'Get off', onCancel: () => this.rise(display) });
  }

  private rise(display: Display): void {
    this.sitting = false;
    display.body.repaint(display.paint);
    display.body.face(display.heading);
    this.world.player.setVisible(true);
  }

  private price({ model, paint }: Display): void {
    const { world, seller, id } = this;
    const roll = dayRoll(world.state.day, 300 + Object.keys(ROOMS).indexOf(id) * 10 + this.room.stands.findIndex(one => one.model === model));
    this.desk.open({
      id: `${id}:${model}`,
      title: `${modelOf(model).name}, ${paintOf(model, paint).name}`, shop: id, seller: seller.name, greeting: seller.sheet,
      lines: salesSheet(model, roll, seller.tricks), room: Math.round(exShowroom(model) * seller.room / 10) * 10,
      goods: { model, paint },
      done: key => key ? this.plans.sold(key, id) : world.shout(seller.leave, this.staff[0], seller.name, 3600),
    });
  }

  /** Where the new one waits, and the person who hands over the key. */
  get counter(): { place: Point; seller: Phaser.GameObjects.Image; name: string; sold: string } {
    return { place: this.at(this.room.door - 14, 246), seller: this.staff[0], name: this.seller.name, sold: this.seller.sold };
  }

  clear(): void {
    if (this.sitting) this.world.player.setVisible(true);
    this.clutter.clear();
  }
}

/** By comfort, from the plank to the sofa. */
const SEATS = [
  'It is a seat in the way that a plank is a seat. But the handlebar is exactly where your hands were already going.',
  'Everything is where a hand would look for it. You could do an hour on this. You could do an hour and enjoy it.',
  'Soft. Not too soft. You move the mirror a little, and now it is your mirror.',
  'It is quieter in here than in your room. Somebody has thought about your lower back, and got paid for it.',
  'The door closes and the city stops. You did not know it could do that. You sit there longer than is polite.',
];
