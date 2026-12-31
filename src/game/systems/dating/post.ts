import { planSpot, planTitle, whenText } from '../../life/dating/diary.ts';
import { isWoman, datingOf, type Note, type Plan, type Wedding } from '../../life/dating/state.ts';
import { womanOf } from '../../life/dating/people.ts';
import { SIZES } from '../../life/dating/wedding.ts';
import { spotOf } from '../../life/stories/spots.ts';
import type { World } from '../world.ts';

/** More than this at once is a pile, not news. */
const AT_ONCE = 2;

const stamp = ({ who, day, minute, text }: Note): string => `${who} ${day} ${minute} ${text}`;

/** Her messages as they arrive, and where he has to be next. */
export class Post {
  private notes: readonly Note[];
  private heard: ReadonlySet<string>;
  private plan: Plan | null | undefined;
  private wedding: Wedding | null | undefined;
  private day = 0;

  constructor(private readonly world: World) {
    this.notes = datingOf(world.state).notes;
    this.heard = new Set(this.notes.map(stamp));
  }

  update(): void {
    const { state } = this.world;
    const { notes, plan, wedding } = datingOf(state);
    if (notes !== this.notes) this.deliver(notes);
    if (plan === this.plan && wedding === this.wedding && this.day === state.day) return;
    Object.assign(this, { plan, wedding, day: state.day });
    this.mark(plan);
    this.banner(wedding);
  }

  private deliver(notes: readonly Note[]): void {
    const fresh = notes.filter(note => !note.mine && !note.read && !this.heard.has(stamp(note))).slice(-AT_ONCE);
    this.notes = notes;
    this.heard = new Set(notes.map(stamp));
    for (const { who, text } of fresh) this.world.toast(isWoman(who) ? womanOf(who).name : who === 'neha' ? 'Neha' : 'Two Cups', { text, icon: 'dt-cups' });
    if (fresh.length) this.world.audio.cue('message');
  }

  private mark(plan: Plan | null): void {
    const { world } = this;
    if (!plan) return world.track('dating', null);
    const spot = planSpot(world.state, plan);
    world.track('dating', { title: planTitle(plan), detail: `${whenText(world.state.day, plan)}, ${spot.name}`.replace(/^./, first => first.toUpperCase()), icon: 'dt-cups', target: { x: spot.x, y: spot.y }, order: plan.day === world.state.day ? 1 : 16 });
  }

  private banner(wedding: Wedding | null): void {
    const { world } = this;
    if (!wedding) return world.track('wedding', null);
    const { hour, at } = SIZES[wedding.size];
    const { x, y, name } = spotOf(at);
    world.track('wedding', wedding.paid
      ? { title: 'Your wedding', detail: `${whenText(world.state.day, { day: wedding.day, minute: hour * 60 })}, ${name}`.replace(/^./, first => first.toUpperCase()), icon: 'dt-ring', target: { x, y }, order: wedding.day === world.state.day ? 0 : 15 }
      : { title: 'Your wedding', detail: 'Two Cups, under Wedding: a size, a day, and a friend for each job', icon: 'dt-ring', order: 15 });
  }
}
