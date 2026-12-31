import type Phaser from 'phaser';
import { dogs } from '../art/friends.ts';
import { place } from '../art/gali/plan.ts';
import { dwellingOf, frontOf } from '../art/homes/plan.ts';
import { pet, petted, PETTING } from '../city/pets.ts';
import { onTrip } from '../life/journey.ts';
import { changeNeeds } from '../life/needs.ts';
import { COURTSHIP, dogOf, feed, fedToday, findOf, hasBiscuits, isHis, isWithHim, NAMES, nameDog, setStaying, takeFind, TRUST, wantsName, type Find } from '../life/stories/dog.ts';
import { stageAt } from '../places.ts';
import { registerSprite } from '../textures.ts';
import { inPicture } from '../view.ts';
import { dayRoll } from '../weather.ts';
import { Dog, LOST } from './pet/dog.ts';
import { Moments } from './pet/moments.ts';
import type { Point, System, World } from './world.ts';

/** Beside his gate, clear of the way in, and the corner of the room that is hers. */
const LANE_GATE = place({ x: 98, y: 172 });
const ROOM_CORNER = { sack: { x: 130, y: 157 }, bowl: { x: 146, y: 150 } } as const;
const REACH = 27;
/** Anything else that E could do is nearer than she is, so that she never stands between him and a door. */
const LAST = REACH - 0.1;
const NOWHERE: Point = { x: -9999, y: -9999 };
/** As near as this she goes through a door with him. */
const AT_HIS_SIDE = 170;
const DROWSY = 7;
/** Minutes out together that are worth a little fun. */
const STROLL = 30;
const FIRST_FIND = 9 * 60;
const FIND_HOURS = 600;

type Place = 'home' | 'outside' | 'away';

/** The dog at the gate: a stranger with principles at first, and then his. */
export function createPet(world: World): System {
  /** She moves house with him, and waits at the door of wherever that is, on the side where no secretary stands. */
  const { home } = world.state.life.property;
  const { sack: SACK, bowl: BOWL } = dwellingOf(home) ?? ROOM_CORNER;
  const front = frontOf(world.state).door;
  const GATE: Point = dwellingOf(home) ? { x: front.x - 18, y: front.y + 4 } : LANE_GATE;
  let dog: Dog;
  let moments: Moments;
  let corner: Phaser.GameObjects.Image[] = [];
  let idle = 0;
  /** He is in another country, and she has only been told. */
  let left = false;

  /** Whether she may come to where he is: the city, the lane and his own room, but nobody's office. */
  function whereabouts(): Place {
    const { player, state } = world;
    const stage = stageAt(player.x, player.y);
    if (state.zone === 'room' || state.zone === 'corridor') return 'home';
    return state.zone === 'office' || (stage && stage !== 'gali') ? 'away' : 'outside';
  }

  function refresh(): void {
    const his = isHis(world.state);
    dog.dress(his);
    for (const thing of corner) thing.setVisible(his);
  }

  /** Where she is when she is not with him. */
  const goHome = (): void => dog.put(GATE, 'wait');

  // --- What E does ---

  function prompt(): string | null {
    if (!dog.sprite.visible || dog.far > REACH || dog.busy) return null;
    const { state, state: { life: { social: { petName } } } } = world;
    const biscuit = hasBiscuits(state) && !fedToday(state);
    if (petName) return biscuit ? `Give ${petName} a biscuit` : `Pet ${petName}`;
    if (wantsName(state)) return 'Give her a name';
    return biscuit ? 'Give her a biscuit' : 'Look at the dog';
  }

  function use(): void {
    const { state } = world;
    const biscuit = hasBiscuits(state) && !fedToday(state);
    if (isHis(state)) return biscuit ? treat() : stroke();
    if (wantsName(state)) return christen();
    if (biscuit) return offer();
    dog.bark();
    world.speak(fedToday(state) ? 'She has had hers for today. She looks at me as if I had said that aloud.' : 'She is looking at my pocket. There is nothing in my pocket. Mr. Gupta sells biscuits.', 3800);
  }

  function offer(): void {
    const { trust } = dogOf(world.state);
    world.apply(feed);
    world.audio.cue('crunch');
    dog.rejoice();
    world.float(`Trust ${trust + 1} of ${TRUST}`, 'good', dog.sprite);
    world.speak(COURTSHIP[trust] ?? COURTSHIP[0], 5200);
  }

  function treat(): void {
    world.apply(feed);
    world.audio.cue('crunch');
    dog.rejoice();
    world.float('+4 fun', 'good', dog.sprite);
  }

  function christen(): void {
    const options = [...NAMES.map(name => ({ id: name as string, label: name, icon: 'paw' as const })), { id: 'own', label: 'Another name', icon: 'study' as const }];
    world.menu({ title: 'She has followed me to the gate, and sat down on my foot. What is she called?', options },
      name => name === 'own' ? world.hud({ type: 'phone', app: 'contacts' }) : call(name), { cancel: 'I have to think' });
  }

  function call(name: string): void {
    const first = !isHis(world.state);
    world.apply(state => nameDog(state, name));
    refresh();
    const { petName } = world.state.life.social;
    if (!first || !petName) return;
    dog.rejoice();
    dog.doing = 'heel';
    world.audio.cue('quest');
    world.toast(petName, { text: 'She comes along now, and sleeps on the rice sack in your room.', tone: 'gold', icon: 'paw' });
  }

  function stroke(): void {
    const fresh = !petted(world.state, 'his');
    if (fresh) world.apply(state => pet(state, 'his'));
    dog.rejoice();
    world.audio.cue('pop');
    if (fresh) world.float(`+${PETTING} fun`, 'good', dog.sprite);
  }

  // --- What she does ---

  function bring(find: Find): void {
    world.apply(state => takeFind(state, find));
    dog.rejoice();
    world.audio.cue('pop');
    world.toast(`${world.state.life.social.petName} has brought ${find.name.toLowerCase()}`, { text: find.line, tone: 'good', icon: 'paw' });
  }

  function accompany(dt: number): void {
    const { player, state } = world;
    const here = whereabouts();
    if (here === 'away') return void (dog.doing = 'wait');
    if (dog.doing === 'wait' && dog.far < AT_HIS_SIDE) dog.put(dog, 'heel');
    // She has her own ways into the house.
    if (dog.doing === 'wait') return state.zone === 'room' ? dog.put(SACK, 'sack') : dog.sprite.visible ? undefined : goHome();
    if (dog.doing === 'sack') {
      if (state.zone !== 'room') dog.put(dog, 'heel');
      return;
    }
    if (!dog.trail.lead(player)) return throughTheDoor();
    if (dog.trail.behind > LOST) return goHome();
    idle = dog.trail.behind < 40 ? idle + dt : 0;
    if (state.zone === 'room' && idle > DROWSY) dog.goTo(SACK);
  }

  /** He is somewhere else from one moment to the next. She was at his side, or she was not. */
  function throughTheDoor(): void {
    if (dog.trail.behind > AT_HIS_SIDE) return goHome();
    const { x, y } = world.player;
    dog.put({ x, y }, 'heel');
  }

  /** Somebody in the lane has fed her all this time. She does not mention it. */
  function welcome(): void {
    const { state } = world;
    if (onTrip(state)) left = true;
    else if (left && world.free && !state.speech) {
      left = false;
      world.apply(now => changeNeeds(now, { fun: 8 }));
      world.toast(`${state.life.social.petName} has kept count`, { text: 'She turned round eleven times, fell over the suitcase, and then acted as if I had been to the shop.', icon: 'heart', tone: 'good' });
    }
  }

  /** She comes out of the same door, and off his feet. */
  function visible(): boolean {
    const near = dog.far < 420 || inPicture(world.scene.cameras.main.worldView, dog, 40);
    if (!isWithHim(world.state)) return near;
    return near && !(whereabouts() === 'away' && !!stageAt(world.player.x, world.player.y));
  }

  function build(): void {
    dog = new Dog(world, GATE);
    moments = new Moments(world, dog);
    corner = ([['dog-sack', SACK], ['dog-bowl', BOWL]] as const).map(([key, { x, y }]) => {
      registerSprite(world.scene, key, dogs[key]);
      return world.scene.add.image(x, y + 3, key, 0).setOrigin(0.5, 1).setDepth(key === 'dog-sack' ? 4 : y);
    });
  }

  return {
    create() {
      build();
      refresh();
      const at = (): Point => {
        const { x, y } = world.player;
        return dog.far <= REACH ? { x: x + LAST, y } : NOWHERE;
      };
      world.addSpot({ id: 'dog', radius: REACH, prompt, use, speaker: 'The dog', at: { get x() { return at().x; }, get y() { return at().y; } } });
      if (!isWithHim(world.state) || whereabouts() === 'away') return;
      if (world.state.zone === 'room') dog.put(SACK, 'sack');
      else dog.put({ x: world.player.x - 14, y: world.player.y + 1 }, 'heel');
    },
    update(dt) {
      if (isWithHim(world.state)) accompany(dt);
      if (isHis(world.state)) welcome();
      dog.sprite.setVisible(visible());
      dog.update(dt);
      moments.update(dt, isWithHim(world.state) && dog.sprite.visible && whereabouts() === 'outside');
    },
    time() {
      const { state } = world;
      if (!isWithHim(state) || !dog.sprite.visible || dog.far > 60) return;
      if (whereabouts() === 'outside' && state.minuteOfDay % STROLL === 0) world.apply(now => changeNeeds(now, { fun: 1 }));
      const find = findOf(state);
      if (find && world.free && !state.riding && !state.speech && state.minuteOfDay > FIRST_FIND + dayRoll(state.day, 823) * FIND_HOURS) bring(find);
    },
    command(action, arg = '') {
      if (action === 'pet:name') call(arg);
      else if (action === 'pet:stay') {
        world.apply(state => setStaying(state, true));
        goHome();
      } else if (action === 'pet:come') world.apply(state => setStaying(state, false));
      else return false;
      return true;
    },
    destroy() {
      moments.destroy();
      dog.destroy();
      for (const thing of corner) thing.destroy();
    },
  };
}
