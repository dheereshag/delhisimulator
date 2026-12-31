import type Phaser from 'phaser';
import { onTrip } from '../life/journey.ts';
import { slate } from '../art/cricket.ts';
import { records, returnBall, stopped, teamHere, teamHours, type Fixture, type Report } from '../life/cricket.ts';
import { cupAwaits } from '../life/festivals.ts';
import { quiet } from '../life/quests/arrivals.ts';
import { friendOf } from '../life/social.ts';
import { nextTalk } from '../life/stories/talk.ts';
import type { MinigameResult } from '../minigames/base.ts';
import { TOP } from '../minigames/cricket/teams.ts';
import { PLACES } from '../places.ts';
import { registerSprite } from '../textures.ts';
import type { SimState } from '../types.ts';
import { Captain } from './cricket/captain.ts';
import { Evening } from './cricket/evening.ts';
import type { System, World } from './world.ts';

const [LEFT, TOP_EDGE] = PLACES.maidan.rect;
const KIT = { x: LEFT + 138, y: TOP_EDGE + 74 } as const;
/** On the wall, over the bricks where the plaster has gone. */
const WALL = { x: LEFT + 111, y: TOP_EDGE + 10 } as const;
const RETURNED = ['“Good arm!” says Rohit. My arm is having a very good day.', 'It went more or less where I was looking.', 'Golu clapped. I bowed. It was one throw.'];

/** Written down once he has been asked to come and play. */
const INVITED = 'cricket-invited';

const clock = ({ day, minuteOfDay }: SimState): number => day * 1440 + minuteOfDay;

/** The cricket ground behind the market: an evening game to watch or join, a bat for the other hours, and a slate. */
export function createCricket(world: World): System {
  const captain = new Captain(world);
  let evening: Evening | null = null;
  let board: Phaser.GameObjects.Image | null = null;
  let shown = -1;

  function create(): void {
    evening = new Evening(world);
    evening.onReturn = threw;
    shown = -1;
    board = world.scene.add.image(WALL.x, WALL.y, slateFor(records(world.state).cricketBest)).setOrigin(0.5, 1).setDepth(WALL.y + 0.5);
    evening.gather(teamHere(world.state));
    const { rohit, ballAt } = evening;
    world.addSpot({
      id: 'cricket-captain', speaker: 'Rohit', radius: 34, at: rohit,
      // Whatever he has to say comes before the game, and the game before his remarks.
      get first() { return friendOf(world.state, 'rohit').met && !nextTalk(world.state, 'rohit'); },
      prompt: () => evening?.here && !cupAwaits(world.state) ? 'Ask Rohit for a game' : null, use: () => captain.meet(),
    });
    world.addSpot({ id: 'cricket-ball', radius: 26, at: ballAt, prompt: () => evening?.asking ? 'Throw the ball back' : null, use: () => evening?.sendBack() });
    world.addSpot({ id: 'cricket-kit', radius: 20, at: KIT, prompt: 'Practise with the old bat', use: () => captain.practise() });
    world.addSpot({ id: 'cricket-slate', radius: 20, at: { x: WALL.x, y: WALL.y + 8 }, prompt: 'Read the slate', use: read });
  }

  function slateFor(best: number): string {
    const key = `cricket-slate-${best}`;
    if (!world.scene.textures.exists(key)) registerSprite(world.scene, key, slate(best));
    return key;
  }

  function read(): void {
    const { cricketBest } = records(world.state);
    world.speak(cricketBest ? `${cricketBest} runs in one match. My handwriting, Rohit’s chalk, everybody’s doubts.` : 'BEST, it says, and then a zero. Somebody has to start.', 3400);
  }

  function threw(): void {
    const before = world.state;
    world.audio.cue('whoosh', { volume: 0.1 });
    world.apply(returnBall);
    if (world.state !== before) world.speak(RETURNED[world.state.day % RETURNED.length], 3000);
  }

  /** Once, until he has played: where everybody is. */
  function invite(before: SimState): void {
    const [from] = teamHours(world.state.day);
    const opened = before.day === world.state.day && before.minuteOfDay < from && world.state.minuteOfDay >= from;
    if (world.state.learned.includes(INVITED) || !opened || records(world.state).cricketTaught || !teamHere(world.state) || onTrip(world.state)) return;
    world.apply(state => ({ ...state, learned: [...state.learned, INVITED] }));
    // On the first day he writes himself.
    if (quiet(world.state)) return;
    world.toast('Rohit is at the cricket ground', { text: 'They are one short. They are always one short. Until 7 PM.', icon: 'bat' });
  }

  function time(before: SimState): void {
    evening?.gather(teamHere(world.state));
    invite(before);
    if (clock(world.state) > clock(before) && teamHere(before) && stopped(world.state)) rained();
  }

  function rained(): void {
    const { x, y } = world.player;
    const [left, top, width, height] = PLACES.maidan.rect;
    if (x > left && x < left + width && y > top && y < top + height) world.speak(stopped(world.state)!, 3200);
  }

  return {
    create,
    time,
    update(dt) {
      evening?.update(dt);
      const { cricketBest } = records(world.state);
      if (cricketBest === shown) return;
      shown = cricketBest;
      board?.setTexture(slateFor(cricketBest));
    },
  };
}

/** Agreed by both sides in 1998 and never opened again. */
const CUP_RULES = ['window', 'dog', 'lastman'] as const;

export interface CupResult {
  finished: boolean;
  won: boolean;
  runs: number;
}

/**
 * The Street Cup final against Sector 9, with bunting, a full crowd and a decider if it is level. Works from anywhere.
 * Time, tiredness, friendship and the counters are settled here; the prize belongs to whoever runs the festival.
 * Returns why nobody can play just now, or null once it has started.
 */
export function startCupFinal(world: World, done: (result: CupResult) => void): string | null {
  const no = stopped(world.state);
  if (no) return no;
  const final: Fixture = { mode: 'cup', tier: TOP, bet: false, rules: CUP_RULES };
  new Captain(world).start(final, (_report: Report, { finished, won, score }: MinigameResult) => done({ finished, won, runs: score }));
  return null;
}
