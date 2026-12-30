import type { Neighbour } from '../art/friends.ts';
import type { Point, System, World } from './world.ts';
import { Hands } from './gali/hands.ts';
import { waitingFor } from '../life/dating/diary.ts';
import { friendOf } from '../life/social.ts';
import { Cast, enlist, nearer, NEIGHBOURS } from './social/cast.ts';
import { Counters } from './social/counters.ts';
import { Line } from './social/phone.ts';
import { Pillion } from './social/pillion.ts';
import { Signs } from './social/signs.ts';
import { Stories } from './social/stories.ts';
import { Talks } from './social/talks.ts';
import { Telling } from './social/telling.ts';

const NOWHERE: Point = { x: -9999, y: -9999 };
const REACH = { walking: 27, counter: 13, stranger: 34, landlady: 46 } as const;
/** He is offered a word before whatever else is done with people who already stand on the map, and whoever has a story to tell comes before their friends. */
const SOONER = { word: 2, counter: 5, story: 9 } as const;

const isShopkeeper = (id: Neighbour): boolean => id === 'chai_tapri' || id === 'general_store' || id === 'mobile_shop';

/** Friends: where they are, what they say, what becomes of them, and what the phone knows about it. */
export function createSocial(world: World): System {
  let parts: { cast: Cast; signs: Signs; telling: Telling; hands: Hands; stories: Stories; talks: Talks; counters: Counters; pillion: Pillion; line: Line };

  /** Friendships as they were at the last look. */
  let diary: unknown;

  /** Follows them about, a little nearer to him than they are. */
  function beside(id: Neighbour): Point {
    const spot = parts.cast.spotOf(id) ?? NOWHERE;
    return nearer(spot, world.player, SOONER[parts.stories.prompt(id) ? 'story' : isShopkeeper(id) ? 'counter' : 'word']);
  }

  /** Until they have met, his landlady says who she is before she says what he owes. */
  const landlady = (id: Neighbour): boolean => id === 'aunty' && !friendOf(world.state, id).met;

  /** Whoever is sent to Raghu for a tea gets to know him before the counter does. */
  const stranger = (id: Neighbour): boolean => id === 'chai_tapri' && !friendOf(world.state, id).met;

  function listen(id: Neighbour): void {
    const { cast, stories, talks } = parts;
    world.addSpot({
      id: 'friend-' + id,
      get radius() { return landlady(id) ? REACH.landlady : stranger(id) ? REACH.stranger : isShopkeeper(id) ? REACH.counter : REACH.walking; },
      get first() { return stranger(id) || (landlady(id) && !waitingFor(world.state)); },
      at: { get x() { return beside(id).x; }, get y() { return beside(id).y; } },
      prompt: () => cast.spotOf(id) && cast.companion !== id && !cast.hushed && !stories.justOver ? stories.prompt(id) ?? talks.prompt(id) : null,
      use: () => stories.prompt(id) ? stories.run(id) : talks.greet(id),
    });
  }

  function refresh(): void {
    diary = world.state.life.social;
    parts.signs.sync();
    parts.stories.track();
    parts.counters.sync();
  }

  return {
    create() {
      const cast = new Cast(world);
      const signs = new Signs(world, cast);
      const telling = new Telling(world, cast, signs);
      const hands = new Hands(world);
      const stories = new Stories(world, cast, telling, hands);
      parts = {
        cast, signs, telling, hands, stories, talks: new Talks(world, cast, signs, telling),
        counters: new Counters(world), pillion: new Pillion(world, cast), line: new Line(world, stories),
      };
      enlist(world, cast);
      cast.sync();
      NEIGHBOURS.forEach(listen);
      parts.line.time();
      refresh();
    },
    update(dt) {
      const { cast, signs, telling, hands, stories } = parts;
      if (world.state.life.social !== diary) refresh();
      if (world.state.phase === 'sleeping') {
        telling.halt();
        stories.halt();
      }
      hands.update(dt);
      cast.update(dt);
      stories.update();
      signs.update(dt);
    },
    time() {
      parts.line.time();
      refresh();
    },
    command: (action, arg) => parts.line.command(action, arg),
    destroy() {
      const { cast, signs, telling, counters, pillion } = parts;
      telling.destroy();
      pillion.destroy();
      counters.destroy();
      signs.destroy();
      cast.destroy();
    },
  };
}
