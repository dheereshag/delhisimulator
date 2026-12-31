import { minutesFor, usualWash, washroomMenu, type WashId } from '../hygiene.ts';
import type { MenuOption } from '../types.ts';
import type { System, World } from './world.ts';
import { Bath } from './washroom/bath.ts';
import { DONE, FRESH, POLISHED } from './washroom/lines.ts';

const SHORT: Record<WashId, string> = { brush: 'teeth', shower: 'shower', shampoo: 'hair', perfume: 'perfume' };

/** The washroom, in the lane and in every home after it: what is still to do today, and him doing it. */
export function createWashroom(world: World): System {
  let bath: Bath;

  const ofToday = (lines: readonly string[]): string => lines[world.state.day % lines.length];

  function payoff(id: WashId): string {
    return id === 'shampoo' && world.state.life.body.look.hair === 'bald' ? POLISHED : ofToday(FRESH[id]);
  }

  /** Everything that is still to do, for one press. A single thing needs no name of its own. */
  function usual(): MenuOption[] {
    const ids = usualWash(world.state);
    if (ids.length < 2) return [];
    const minutes = ids.reduce((sum, id) => sum + minutesFor(id), 0);
    return [{ id: 'usual', icon: 'shower', label: `The usual · ${ids.map(id => SHORT[id]).join(', ')} · ${minutes} min` }];
  }

  /** One after the other. Whoever hurries through one of them hurries through the rest. */
  function inTurn([id, ...rest]: readonly WashId[], hurried = false): void {
    bath.start(id, soon => rest.length ? inTurn(rest, soon) : world.speak(payoff(id), 3200), hurried);
  }

  /** `title` is what he has to say about the last thing he did here. */
  function choose(title?: string): void {
    const menu = washroomMenu(world.state);
    if (title && menu.options.every(({ disabled }) => disabled)) return world.speak(title, 3200);
    if (!menu.options.length) return world.speak(ofToday(DONE), 3200);
    world.menu({ title: title ?? menu.title, options: [...usual(), ...menu.options] }, id => {
      if (id === 'usual') return inTurn(usualWash(world.state));
      bath.start(id as WashId, () => choose(payoff(id as WashId)));
    }, { cancel: 'That will do' });
  }

  return {
    create() {
      bath = new Bath(world);
      const { events } = world.scene;
      const wash = (): void => choose();
      events.on('washroom:wash', wash);
      events.once('shutdown', () => events.off('washroom:wash', wash));
    },
    update(dt) { bath.update(dt); },
    command(action) {
      if (action !== 'washroom:open') return false;
      choose();
      return true;
    },
  };
}
