import type Phaser from 'phaser';
import { registerAtlas } from '../../art/landmarks/atlas.ts';
import { COLD, entrances, FRONT, LAMPS } from '../../art/gym/doors.ts';
import { place as laneAt } from '../../art/gali/plan.ts';
import type { HouseId } from '../../life/gym.ts';
import { HOUSES, isOpen, WOMENS_HOURS, womensHours } from '../../life/gym/houses.ts';
import { PLACES } from '../../places.ts';
import { formatClock } from '../../simulation.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, Spot, World } from '../world.ts';

const ATLAS = 'gym-fronts';
/** Whoever rides past faster than this is not looking for a gym. */
const PARKING = 55;
const FEET: Record<HouseId, Point> = { popular: laneAt({ x: FRONT.stairs.x, y: FRONT.stairs.y + 6 }), fittown: PLACES.fittown.door, twentyfour: PLACES.twentyfour.door };
/** Where he leaves the scooter. */
const KERB: Record<HouseId, Point> = { popular: FEET.popular, fittown: PLACES.fittown.curb, twentyfour: PLACES.twentyfour.curb };
const PROMPT: Record<HouseId, string> = { popular: 'Up to Popular Welding Works', fittown: 'Up to FitTown', twentyfour: 'Into TwentyFour' };

const nextOpening = (house: HouseId, minute: number): number => {
  const starts = HOUSES[house].hours!.map(([from]) => from);
  return starts.find(from => from > minute) ?? starts[0];
};

/** The three doors, and everything of theirs that can be seen from the street. */
export class Fronts {
  private readonly spots: Spot[];
  private readonly lit: Phaser.GameObjects.Image[] = [];
  private readonly lamps: Phaser.GameObjects.Image[] = [];

  constructor(private readonly world: World, private readonly enter: (house: HouseId) => void) {
    registerAtlas(world.scene, ATLAS, entrances);
    this.hang('plot', FRONT.plot, 1.5);
    this.hang('window', FRONT.window, FRONT.window.y + 101);
    this.hang('stairway', FRONT.stairway, FRONT.window.y + 101);
    this.building();
    const foot = laneAt(FRONT.stairs);
    world.shadow(world.scene.add.image(foot.x, foot.y, ATLAS, 'stairs:0').setOrigin(0.5, 1).setDepth(foot.y));
    this.spots = (Object.keys(FEET) as HouseId[]).map(house => world.addSpot({ id: `gym:in:${house}`, prompt: PROMPT[house], radius: 20, at: FEET[house], use: () => this.knock(house) }));
    for (const house of Object.keys(KERB) as HouseId[]) this.spots.push(this.kerb(house));
  }

  /** Something flat, hung by its top left corner. */
  private hang(name: 'plot' | 'window' | 'stairway', { x, y }: Point, depth: number): void {
    const { scene } = this.world;
    scene.add.image(x, y, ATLAS, name + ':0').setOrigin(0).setDepth(depth);
    if (name === 'window') this.lit.push(scene.add.image(x, y, ATLAS, 'window:lit:0').setOrigin(0).setDepth(DEPTH_GLOW).setAlpha(0));
  }

  private building(): void {
    const { scene } = this.world;
    const { w, h } = entrances.building;
    const [x, y] = [FRONT.building.x + w / 2, FRONT.building.y + h];
    scene.add.image(x, y, ATLAS, 'building:0').setOrigin(0.5, 1).setDepth(y);
    this.lit.push(scene.add.image(x, y, ATLAS, 'building:lit:0').setOrigin(0.5, 1).setDepth(DEPTH_GLOW).setAlpha(0));
    for (const lamp of LAMPS) this.lamps.push(this.world.glow(x + lamp.x, y + lamp.y, lamp.scale, { tint: COLD, always: true }));
  }

  /** Nobody rides up the stairs, so this is where it says so. An order in hand comes first. */
  private kerb(house: HouseId): Spot {
    const { world } = this;
    return world.addSpot({
      id: `gym:kerb:${house}`, radius: 32, at: KERB[house], riding: true, use: () => world.dismount(),
      prompt: () => world.state.riding && !world.state.life.gig.bag.length && world.speed < PARKING ? `Park for ${HOUSES[house].name}` : null,
    });
  }

  private knock(house: HouseId): void {
    const { world } = this;
    const { minuteOfDay } = world.state;
    if (womensHours(house, minuteOfDay)) return world.speak(`Women’s hours until ${formatClock(WOMENS_HOURS[1])}. The stairs will still be here.`);
    if (!isOpen(house, minuteOfDay)) return world.speak(`Closed. Open again at ${formatClock(nextOpening(house, minuteOfDay))}.`);
    this.enter(house);
  }

  light(day: number): void {
    const night = Math.min(1, (1 - day) * 1.4);
    for (const image of this.lit) image.setAlpha(night);
    for (const lamp of this.lamps) lamp.setAlpha(0.42 * night);
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}
