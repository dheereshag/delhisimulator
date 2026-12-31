import { place } from '../../../art/country/plan.ts';
import type { Point } from '../../world.ts';
import { Figure } from '../figure.ts';
import type { Land } from '../land.ts';
import { FLAT, PIECES } from '../painter.ts';
import { RINGS } from '../script/road.ts';
import { stand, type Task } from './task.ts';

const [LASTS, WALK, FOLLOW, GAP] = [55, 60, 54, 34];
/** Seconds of four feet that tar can bear, and how near those feet have to be. */
const [BEARS, REACH] = [0.9, 15];
/** She stops to think every so often, and comes when she is called. */
const [EVERY, THINKS] = [5.5, 4.5];
const ROAD: readonly [number, number, number, number] = [880, 664, 1330, 708];

interface Beast { figure: Figure; thinks: number; next: number }
interface Ring { at: Point; left: number; chalk: Phaser.GameObjects.Image }

/** Three buffaloes go home across one day of tar. He only holds the rope. */
export function leading({ world, stage }: Land, done: (bare: readonly Point[]) => void): Task {
  const { scene } = world;
  const me = { x: 900, y: 706 };
  const herd: Beast[] = [0, 1, 2].map(i => ({ figure: new Figure(world, 'buffalo', { x: 866 - i * GAP, y: 708 }, { beast: true, facing: 'right' }), thinks: 0, next: EVERY * (0.7 + i * 0.35) }));
  const rings: Ring[] = RINGS.map(at => {
    const { x, y } = place(at);
    return { at, left: BEARS, chalk: scene.add.image(x, y, PIECES, 'chalk-ring:0').setDepth(1.7) };
  });
  const holes: Phaser.GameObjects.Image[] = [];
  let [clock, called] = [0, 0];
  stage.closed = true;

  const bare = (): number => rings.filter(({ left }) => left <= 0).length;

  function open(ring: Ring): void {
    ring.chalk.setVisible(false);
    holes.push(scene.add.image(ring.chalk.x, ring.chalk.y, FLAT, 'hole-exam:0').setDepth(1.65));
    world.audio.cue('crunch', { volume: 0.2, rate: 0.6 });
    world.float('There it is', 'good', ring.chalk);
  }

  /** Each follows the one in front of it, and the first follows him. */
  function follow(beast: Beast, ahead: Point, dt: number): void {
    const { figure } = beast;
    if ((beast.next -= dt) < 0) [beast.thinks, beast.next] = [THINKS, EVERY + THINKS + Math.random() * 4];
    if ((beast.thinks -= dt) > 0) return void figure.stop().stand(3);
    const { x, y } = figure.here;
    const [dx, dy] = [ahead.x - x, ahead.y - y];
    const far = Math.hypot(dx, dy);
    if (far < GAP) return void figure.stop().stand(2);
    figure.go({ x: ahead.x - dx / far * (GAP - 2), y: ahead.y - dy / far * (GAP - 2) }, far > GAP * 2.2 ? FOLLOW * 1.35 : FOLLOW);
    figure.update(dt);
  }

  function tread(dt: number): void {
    for (const ring of rings) {
      if (ring.left <= 0) continue;
      const feet = herd.filter(({ figure: { here } }) => Math.abs(here.x - ring.at.x) < REACH && Math.abs(here.y - 4 - ring.at.y) < REACH * 0.8).length;
      ring.left -= feet * dt;
      ring.chalk.setAlpha(0.35 + 0.65 * Math.max(0, ring.left / BEARS));
      if (ring.left <= 0) open(ring);
    }
  }

  return {
    view: () => ({
      title: 'Taking them home', stats: [['Rings bare', `${bare()} of ${rings.length}`], ['Tar sets in', `${Math.max(0, Math.ceil(LASTS - clock))} s`]],
      hint: 'Lead them over the chalk rings. They walk where you walked. If one stops to think, call her with E.', shout: herd.some(({ thinks }) => thinks > 0) ? 'She is thinking' : clock < called ? 'Come on, ladies' : undefined, tone: 'gold',
    }),
    update(dt, { x, y, pressed }) {
      clock += dt;
      const size = Math.hypot(x, y) || 1;
      me.x = Math.max(ROAD[0], Math.min(ROAD[2], me.x + x / size * WALK * dt));
      me.y = Math.max(ROAD[1], Math.min(ROAD[3], me.y + y / size * WALK * dt));
      stand(world, me, x || y ? { x, y } : undefined, x || y ? clock : 0);
      if (pressed) {
        world.audio.cue('moo', { volume: 0.12 });
        called = clock + 0.9;
        for (const beast of herd) beast.thinks = 0;
      }
      herd.forEach((beast, i) => follow(beast, i ? herd[i - 1].figure.here : me, dt));
      tread(dt);
      return clock >= LASTS || bare() === rings.length;
    },
    end(finished) {
      for (const { figure } of herd) figure.destroy();
      for (const image of [...holes, ...rings.map(({ chalk }) => chalk)]) image.destroy();
      stage.closed = false;
      if (!finished) return;
      done(rings.filter(({ left }) => left <= 0).map(({ at }) => at));
    },
  };
}
