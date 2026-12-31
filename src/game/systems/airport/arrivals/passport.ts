import { ARRIVALS, place } from '../../../art/airport/plan.ts';
import { through } from '../../../life/flights/hall.ts';
import { atHome, atTheirBorder, helloLine } from '../../../life/flights/questions.ts';
import { at } from '../../../life/flights/state.ts';
import type { Country } from '../../../life/papers.ts';
import { advanceMinutes } from '../../../simulation.ts';
import { Clutter } from '../../garage/props.ts';
import { perform } from '../../office/script.ts';
import type { World } from '../../world.ts';
import { Gatepost } from '../gatepost.ts';
import { Flyer, prop, says, type Stage } from '../people.ts';
import { Asking } from '../questions.ts';
import { Lane } from '../queue.ts';

const ROWS = [172, 228] as const;

/** The first sentence of a country, said through glass. */
export class PassportRoom implements Stage {
  private readonly clutter: Clutter;
  private readonly officers: Flyer[];
  private readonly lanes: Lane[];
  private readonly post: Gatepost;
  private asking: Asking | null = null;

  constructor(private readonly world: World, private readonly where: Country | null) {
    const { booth } = ARRIVALS.passport;
    this.clutter = new Clutter(world);
    this.post = new Gatepost(world, booth + 30, 'passport');
    this.officers = ROWS.map((y, i) => {
      const foot = place({ x: booth + 34, y: y + 4 });
      this.clutter.image(prop(world, 'booth', foot));
      this.clutter.wall(foot.x - 13, foot.y - 14, 26, 14);
      return new Flyer(world, where ? 'local' : i ? 'officer' : 'bhatia', { x: foot.x, y: foot.y - 6 }, foot.y - 1).face('left');
    });
    this.lanes = ROWS.map((y, i) => new Lane(world, { ...place({ x: booth, y: y + 5 }), from: place({ x: 60, y: 0 }).x, people: 4 + i, every: where ? 2.2 + i : 3 - i }, world.state.day * 5 + i * 9, place({ x: ARRIVALS.passport.to + 14, y: 214 })));
    ROWS.forEach((y, i) => this.clutter.spot({ id: `fly:in:${i}`, at: place({ x: booth + 8, y: y + 6 }), radius: 20, prompt: () => at(world.state, 'passport') && this.lanes[i].first ? 'Passport' : null, use: () => this.stand(i) }));
    // Between the ropes it looks like the shortest queue of all.
    this.clutter.spot({ id: 'fly:between', at: place({ x: booth + 8, y: (ROWS[0] + ROWS[1]) / 2 + 5 }), radius: 30, prompt: () => at(world.state, 'passport') && !this.lanes.some(lane => lane.inside) ? 'Between the queues' : null, use: () => this.between() });
  }

  private between(): void {
    this.world.shout('Sir, that is the space between two queues. They are above you and below you, and both of them were here first.', this.officers[0], this.name, 4200);
  }

  private get name(): string {
    return this.where ? 'The officer behind the glass' : 'Officer Bhatia';
  }

  private stand(i: number): void {
    const { world, where } = this;
    const { state } = world;
    this.asking = new Asking(world, { at: this.officers[i], name: this.name }, where ? atTheirBorder(state, where) : [atHome(state)], 8, wrong => {
      this.asking = null;
      world.audio.cue('stamp');
      world.apply(s => through(advanceMinutes(s, 2 + wrong * 8), 'passport'));
      perform(world, where ? [{ text: helloLine(where) }] : [says(this.officers[i], this.name)('Welcome home. You have got thinner. No? Then it is the photograph.')], () => {});
    });
  }

  update(dt: number): void {
    this.asking?.update(dt);
    this.post.update();
    for (const lane of this.lanes) lane.update(dt);
  }

  destroy(): void {
    this.asking?.destroy();
    this.post.destroy();
    this.clutter.clear();
    for (const one of [...this.officers, ...this.lanes]) one.destroy();
  }
}
