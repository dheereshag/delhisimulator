import type Phaser from 'phaser';
import { place } from '../../art/country/plan.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import { headingFrame } from '../../art/voxel.ts';
import { applyEffects } from '../../life/effects.ts';
import { openRoad, spoilTar } from '../../life/farm/road.ts';
import type { Point } from '../world.ts';
import { villager, type Who } from './cast.ts';
import { Figure } from './figure.ts';
import type { Land } from './land.ts';
import { RINGS } from './script/road.ts';
import { playing } from './work/scene.ts';
import { stand } from './work/task.ts';

const HEADINGS = 32;
type Places = Partial<Record<Who, Point>>;

/** Everybody leaves whatever they were doing and stands along the road. */
function gather({ folk }: Land, places: Places): Record<string, Figure> {
  return Object.fromEntries(Object.entries(places).map(([who, at]) => [who, folk.borrow(who as Who).put(at).stand(null, at.y > 686 ? 'up' : 'down')]));
}
const release = ({ folk }: Land, places: Places): void => {
  for (const who of Object.keys(places)) folk.giveBack(who as Who);
};

interface Vehicle { image: Phaser.GameObjects.Image; go(spot: Point & { heading?: number }): void }
function vehicle({ world }: Land, texture: string): Vehicle {
  const image = world.scene.add.image(0, 0, texture, 0);
  return {
    image,
    go({ x, y, heading = Math.PI }) {
      const at = place({ x, y });
      image.setFrame(headingFrame(heading, HEADINGS)).setPosition(at.x, at.y).setDepth(at.y);
    },
  };
}

/** Starts fast, arrives gently. */
const ease = (t: number): number => 1 - (1 - Math.max(0, Math.min(1, t))) ** 2;

// --- The minister, and The Minister ---

const WATCHERS: Places = {
  bimla: { x: 1180, y: 664 }, lalit: { x: 1214, y: 666 }, munni: { x: 1236, y: 714 }, tony: { x: 1156, y: 668 }, harpal: { x: 1130, y: 666 }, rathi: { x: 1106, y: 668 }, yusuf: { x: 1188, y: 716 }, girdhari: { x: 1170, y: 718 },
};

/** A white car, one day of tar, and a hole that was there first. */
export function visit(land: Land, bare: readonly Point[]): void {
  const { world, works, stage } = land;
  const cast = gather(land, WATCHERS);
  stage.closed = true;
  stage.wearThrough(bare);
  const share = bare.length / RINGS.length;
  const car = vehicle(land, 'vehicle-car-0');
  const minister = new Figure(world, 'minister', { x: 1296, y: 712 }, { facing: 'left' });
  minister.show(false);
  const deep = share >= 0.4;
  const say = (who: Who, words: string, ms: number): void => world.shout(words, cast[who].image, villager(who).name, ms);
  stand(world, { x: 1212, y: 720 }, { x: 0, y: -1 });
  works.start(playing(world, {
    title: 'The minister, and The Minister',
    beats: [
      [0.4, () => say('tony', 'Smooth as a sweet. You will see. Everybody smile at the road.', 3000)],
      [3.2, () => { stage.wearThrough([...bare, RINGS[4]]); world.scene.cameras.main.shake(260, 0.006); world.audio.cue('crash', { volume: 0.16 }); car.image.setAngle(-13).setY(car.image.y + 5); }],
      [1, () => { minister.show(true); world.audio.cue('groan', { volume: 0.12 }); }],
      [0.8, () => world.shout(deep ? 'What was that?' : 'It gave way. Under one car. One.', minister.image, 'The minister', 2400)],
      [2.4, () => say('munni', 'The Minister.', 2200)],
      [2, () => world.shout('Yes? I am the minister.', minister.image, 'The minister', 2200)],
      [2.2, () => say('munni', 'No. That is. You are in it. It is one metre forty.', 3200)],
      [3.2, () => say('lalit', 'And we are live. Nine thousand people. Good evening, Peru.', 3000)],
      [3, () => world.shout('Who measured this road?', minister.image, 'The minister', 2200)],
      [2, () => { for (const who of ['bimla', 'harpal', 'yusuf', 'girdhari'] as const) cast[who].stand(POSE.cheer); say('rathi', 'I, ah. On paper?', 2400); }],
      [2.4, () => {}],
    ],
    update: (_, clock) => { if (clock < 3.6) car.go({ x: 1420 - 158 * ease((clock - 0.4) / 3.2), y: 690 }); },
    end: () => {
      car.image.destroy();
      minister.destroy();
      release(land, WATCHERS);
      stage.closed = false;
      world.apply(state => applyEffects(spoilTar(state, share), { fun: 14 + Math.round(share * 6), mood: 'happy' }));
      world.hud({ type: 'card', card: {
        kicker: 'The Evening Horn', title: 'Minister finds road', icon: 'petition', button: 'Keep the cutting',
        lines: ['A minister’s car sank to its axle yesterday in a hole that had been registered under the same name by a ten-year-old.', 'The film has been watched 400,000 times. The ministry has asked for a measurement by tomorrow, “with a tape”.'],
      } });
    },
  }));
}

// --- The day it opens ---

const CROWD: Places = {
  bimla: { x: 976, y: 664 }, munni: { x: 1004, y: 666 }, harpal: { x: 1030, y: 664 }, phoolwati: { x: 948, y: 666 }, lalit: { x: 1056, y: 664 }, girdhari: { x: 832, y: 664 }, yusuf: { x: 908, y: 664 },
  kamla: { x: 920, y: 722 }, dharampal: { x: 944, y: 722 }, pooja: { x: 968, y: 722 }, rathi: { x: 1080, y: 666 }, boy1: { x: 1018, y: 722 }, boy2: { x: 1032, y: 724 },
};
const RIBBON = 1000;

/** Salma’s tanker goes first, because it has paid the most. */
export function openingDay(land: Land): void {
  const { world, works, stage } = land;
  const cast = gather(land, CROWD);
  stage.closed = true;
  const tanker = vehicle(land, 'country-tanker');
  const ribbon = world.scene.add.graphics().setDepth(place({ x: 0, y: 716 }).y);
  const draw = (cut: number): void => {
    const [top, bottom] = [place({ x: RIBBON, y: 652 }), place({ x: RIBBON, y: 706 })];
    ribbon.clear().fillStyle(0xd8432f).fillRect(top.x, top.y, 3, (bottom.y - top.y) / 2 * (1 - cut)).fillRect(top.x, bottom.y - (bottom.y - top.y) / 2 * (1 - cut), 3, (bottom.y - top.y) / 2 * (1 - cut));
  };
  const say = (who: Who, words: string, ms: number): void => world.shout(words, cast[who].image, villager(who).name, ms);
  let [cut, from] = [-1, Infinity];
  draw(0);
  stand(world, { x: 996, y: 722 }, { x: 0, y: -1 });
  works.start(playing(world, {
    title: 'The road is opened',
    beats: [
      [0.4, () => say('bimla', 'Four metres. I have measured it, he has measured it, and a child of ten has measured it. No speeches. Munni, the scissors.', 4600)],
      [4.6, () => { cut = 0; world.audio.cue('cheer', { volume: 0.22 }); for (const who of Object.keys(cast)) cast[who].stand(POSE.cheer); }],
      [1, () => { from = 0; say('phoolwati', 'Let the milk go first.', 2400); }],
      [3.4, () => { for (const who of Object.keys(cast)) cast[who].stand(POSE.clap); world.audio.cue('applause', { volume: 0.2 }); }],
      [1.6, () => say('harpal', 'Not a drop. Children, that is what we call a straight line.', 3400)],
      [3.4, () => say('munni', 'I have written the date. There is nothing else to write.', 3400)],
      [3.4, () => {}],
    ],
    update(dt) {
      if (cut >= 0 && cut < 1) draw(cut = Math.min(1, cut + dt * 2));
      if (from < Infinity) from += dt;
      tanker.go({ x: 1264 - (from < Infinity ? from * 130 : 0), y: 692 });
    },
    end: () => {
      tanker.image.destroy();
      ribbon.destroy();
      release(land, CROWD);
      stage.closed = false;
      world.apply(state => applyEffects(openRoad(state), { fun: 30, mood: 'happy', xp: { charm: 40 } }));
      world.toast('The village road is open', { text: 'Try it. From the lane to the farm gate, without standing up once.', tone: 'gold' });
      world.audio.cue('level-up', { volume: 0.25 });
    },
  }));
}
