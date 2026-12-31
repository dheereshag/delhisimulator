import type Phaser from 'phaser';
import { MISSION_PROPS } from '../../art/missions.ts';
import { apply, openingProblem, openings } from '../../career.ts';
import { applyEffects, type Effects } from '../../life/effects.ts';
import { currentOwned, missingPaper } from '../../life/garage.ts';
import { kept, takeKept, tierIn, type District } from '../../life/respect.ts';
import { message } from '../../life/social.ts';
import type { Point, Spot, World } from '../world.ts';
import { village } from './kit.ts';

interface Perk { id: string; art: string; district: District; tier: number; at: Point; days: number; prompt: string; words: string; gives: Effects }

/** Small things that somebody keeps for him, once he is somebody. */
const PERKS: readonly Perk[] = [
  { id: 'cup', art: 'tea', district: 'market', tier: 1, at: { x: 720, y: 340 }, days: 1, prompt: 'Your cup, on the house · +3 HP', words: 'Raghu does not say anything. He only puts it down, on the side where I stand.', gives: { hp: 3, energy: 4, fun: 3 } },
  { id: 'samosa', art: 'samosa', district: 'offices', tier: 1, at: { x: 1448, y: 1030 }, days: 1, prompt: 'The samosa that was kept for you · +4 HP', words: 'The guard has kept it in his cap. I have decided to be moved, and not to think about it.', gives: { hp: 4, fun: 4 } },
  { id: 'tea', art: 'tea', district: 'village', tier: 1, at: village(1108, 812), days: 1, prompt: 'Tea, before you sit down · +4 HP', words: 'It arrived before I did. In Yellowfield they hear a scooter and light the stove.', gives: { hp: 4, energy: 6 } },
  { id: 'cot', art: 'cot', district: 'village', tier: 2, at: village(936, 776), days: 1, prompt: 'Lie down on your string bed in the shade · +16 energy', words: 'Somebody has moved the bed, because the shade had moved.', gives: { energy: 16, fun: 6 } },
  { id: 'sack', art: 'sack', district: 'village', tier: 3, at: village(1076, 822), days: 7, prompt: 'Your sack of whatever is ripe · +3 meals', words: 'This week it is cauliflower. There is no arguing with cauliflower.', gives: { groceries: 3, fun: 4 } },
];
const WINDOW = { x: 150, y: 1290 };
const [RECRUITER, WEEK] = ['recruiter', 7] as const;

/** What the clerk would tell anybody, if he told anybody anything. */
function advice(world: World): string {
  const one = currentOwned(world.state);
  const missing = missingPaper(world.state, one);
  if (!missing) return '“You? You have everything. I looked twice, I was so surprised.”';
  return missing === 'insurance' ? '“Your insurance is missing. The Garage app sells it. I did not say that, a wall said it.”' : '“Your smoke certificate has run out. It takes one minute at the pump. Most people come here first, and it takes a year.”';
}

export class Perks {
  private readonly spots: Spot[];
  private readonly things: Phaser.GameObjects.Image[];

  constructor(private readonly world: World) {
    this.things = PERKS.map(({ art, at }) => world.scene.add.image(at.x, at.y - 4, MISSION_PROPS, art + ':0').setOrigin(0.5, 1).setDepth(at.y - 4).setVisible(false));
    this.spots = PERKS.map(perk => world.addSpot({
      id: 'perk-' + perk.id, at: perk.at, radius: 18,
      prompt: () => this.ready(perk) ? perk.prompt : null,
      use: () => this.take(perk),
    }));
    this.spots.push(world.addSpot({
      id: 'perk-clerk', at: WINDOW, radius: 16, prompt: () => tierIn(world.state, 'permit') >= 1 ? 'Ask the clerk which paper you are missing' : null,
      use: () => world.speak(advice(world), 4200),
    }));
  }

  private ready({ id, district, tier, days }: Perk): boolean {
    const { state } = this.world;
    return tierIn(state, district) >= tier && kept(state, id, days);
  }

  /** What is kept for him can be seen from the road. */
  show(): void {
    this.things.forEach((thing, i) => thing.setVisible(this.ready(PERKS[i])));
  }

  private take({ id, words, gives }: Perk): void {
    const { world } = this;
    world.apply(state => takeKept(applyEffects(state, gives), id));
    world.audio.cue('slurp');
    world.speak(words, 3600);
    this.show();
  }

  /** Once a week, when the offices think well of him, Ms. D'Souza finds him a room with a panel in it. */
  morning(): void {
    const { world } = this;
    const { state } = world;
    if (tierIn(state, 'offices') < 2 || !kept(state, RECRUITER, WEEK) || state.minuteOfDay < 600) return;
    const opening = openings(state).find(one => !openingProblem(state, one));
    if (!opening) return;
    world.apply(now => message(apply(takeKept(now, RECRUITER), opening, 'recruiter', 0), 'Ms. D’Souza', 'I have mentioned you to somebody. There is an interview in your Work app. You may say no, but do it in good shoes.'));
    world.toast('Ms. D’Souza has mentioned you', { text: 'There is an interview in the Work app', icon: 'mail' });
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
    for (const thing of this.things) thing.destroy();
  }
}
