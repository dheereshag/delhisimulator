import { farmOf, leased } from '../../life/farm.ts';
import { CROPS, ripeOn } from '../../life/farm/crops.ts';
import type { World } from '../world.ts';
import { agendaOf, onMap, type Todo } from './agenda.ts';

const IDS = ['country-road', 'country-plot', 'country-chore'] as const;

/** What wants doing in the villages, on screen while he is there and nowhere else. */
export class Compass {
  private shown = '';

  constructor(private readonly world: World) {}

  show(): void {
    const { road, plot, chores } = agendaOf(this.world.state);
    this.put([road, plot, chores[0] ?? null]);
  }

  hide(): void { this.put([null, null, null]); }

  private put(todos: readonly (Todo | null)[]): void {
    const now = JSON.stringify(todos);
    if (now === this.shown) return;
    this.shown = now;
    for (const [i, id] of IDS.entries()) {
      const todo = todos[i];
      this.world.track(id, todo && { title: todo.title, detail: todo.detail, icon: todo.icon, target: onMap(todo), tone: i === 2 ? 'good' : 'info', order: 12 + i });
    }
  }

  /** A field that is ready says so once, wherever he is. */
  morning(): void {
    const { state, scene } = this.world;
    if (!leased(state)) return;
    const { crop } = farmOf(state).strips.find(strip => strip.crop && ripeOn(strip) === state.day) ?? {};
    if (!crop) return;
    const { name, waits } = CROPS[crop];
    scene.time.delayedCall(2500, () => this.world.toast(`${name}, ready to cut`, { text: `Dharampal has phoned, in order to say nothing about it. It waits ${waits} days.`, tone: 'good', icon: crop }));
  }
}
