import { BOOTH_X, LANES, place, ROOMS } from '../../art/airport/plan.ts';
import { applyEffects } from '../../life/effects.ts';
import { paceOf, through } from '../../life/flights/hall.ts';
import { atTheBorder } from '../../life/flights/questions.ts';
import { flightsOf } from '../../life/flights/state.ts';
import { advanceMinutes } from '../../simulation.ts';
import { Clutter } from '../garage/props.ts';
import { pass, perform, type Line } from '../office/script.ts';
import type { World } from '../world.ts';
import { Gatepost } from './gatepost.ts';
import { Flyer, prop, says, type Stage } from './people.ts';
import { Asking } from './questions.ts';
import { Lane } from './queue.ts';

const NAMES = ['Officer Bhatia', 'Officer Rao', 'Officer Bhatia’s nephew'] as const;
const LOOKS = ['bhatia', 'officer', 'officer'] as const;
const SIDE_ROOM = 25;

/** Three queues, of which his is the slow one until he changes. */
export class Border implements Stage {
  private readonly clutter: Clutter;
  private readonly officers: Flyer[];
  private readonly lanes: Lane[];
  private readonly post: Gatepost;
  private asking: Asking | null = null;
  private told = false;

  constructor(private readonly world: World) {
    const { day } = world.state;
    this.clutter = new Clutter(world);
    this.post = new Gatepost(world, BOOTH_X - 4, 'border');
    this.officers = LANES.map((y, i) => {
      const at = place({ x: BOOTH_X, y: y + 4 });
      this.clutter.image(prop(world, 'booth', at));
      this.clutter.wall(at.x - 13, at.y - 14, 26, 14);
      return new Flyer(world, LOOKS[i], { x: at.x + 1, y: at.y - 6 }, at.y - 1).face('left');
    });
    // The ropes between them, so that a choice is a choice
    for (const y of LANES) this.clutter.wall(...this.rope(y + 19));
    this.lanes = LANES.map((y, i) => new Lane(world, { ...place({ x: BOOTH_X - 34, y: y + 5 }), from: place({ x: ROOMS.border.from + 18, y: 0 }).x, people: 4 - i % 2, every: 3.4 * paceOf(day, i) }, day * 3 + i * 11, place({ x: ROOMS.border.to + 8, y: 214 })));
    this.spots();
  }

  private rope(y: number): [number, number, number, number] {
    const { x, y: top } = place({ x: ROOMS.border.from + 40, y });
    return [x, top - 2, 118, 3];
  }

  private get done(): boolean {
    return flightsOf(this.world.state).step !== 'border';
  }

  private spots(): void {
    const { world, clutter } = this;
    LANES.forEach((y, i) => {
      clutter.spot({ id: `fly:booth:${i}`, at: place({ x: BOOTH_X - 26, y: y + 6 }), radius: 20, prompt: () => !this.done && this.lanes[i].first && !this.lanes[i].slipped ? NAMES[i] : null, speaker: NAMES[i], use: () => this.stand(i) });
    });
    clutter.spot({ id: 'fly:cutter', at: world.player, radius: 6, prompt: () => this.cut ? 'Excuse me. There is a queue' : null, use: () => this.protest() });
  }

  private get cut(): Lane | undefined {
    return this.lanes.find(lane => lane.inside && lane.slipped);
  }

  private protest(): void {
    const { world, cut } = this;
    if (!cut) return;
    cut.sendBack();
    world.audio.cue('pop');
    world.apply(state => applyEffects(state, { xp: { charm: 2 }, fun: 1 }));
    world.speak('He goes. A whole bench of people nods at me without looking up. I have never been so popular.', 3000);
  }

  // --- At the glass ---

  private stand(i: number): void {
    const { world } = this;
    const who = { at: this.officers[i], name: NAMES[i] };
    this.asking = new Asking(world, who, atTheBorder(world.state), 7, wrong => {
      this.asking = null;
      if (wrong >= 2) return this.aside(i);
      this.stamp(i, wrong * 5 + 2);
    });
  }

  private aside(i: number): void {
    const say = says(this.officers[i], NAMES[i]);
    perform(this.world, [say('Please sit there for a moment.'), { text: 'There is a small room with a large clock. Nobody comes in. I tell the clock everything.' }], () =>
      pass(this.world, state => advanceMinutes(state, SIDE_ROOM), () => this.stamp(i, 0, [say('It was somebody else with your birthday. Good journey.')])));
  }

  private stamp(i: number, minutes: number, last: readonly Line[] = [says(this.officers[i], NAMES[i])('Come back also.')]): void {
    const { world } = this;
    world.audio.cue('stamp');
    world.scene.cameras.main.shake(90, 0.002);
    world.apply(state => through(advanceMinutes(state, minutes), 'border'));
    perform(world, last, () => {});
  }

  update(dt: number): void {
    this.asking?.update(dt);
    this.post.update();
    for (const lane of this.lanes) lane.update(dt);
    if (this.told || this.done || !this.lanes.some(lane => lane.inside)) return;
    this.told = true;
    this.world.speak('Close to the one in front. A gap here is an invitation.', 3000);
  }

  destroy(): void {
    this.asking?.destroy();
    this.post.destroy();
    this.clutter.clear();
    for (const one of [...this.officers, ...this.lanes]) one.destroy();
  }
}
