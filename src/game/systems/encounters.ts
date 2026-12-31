import type Phaser from 'phaser';
import { encounterPeople, encounterProps, PEOPLE_ATLAS, PROPS_ATLAS } from '../art/encounters.ts';
import { registerAtlas } from '../art/landmarks/atlas.ts';
import { choose, delivering, deliverLetters, meet, PLANS, ready, SITES, type EncounterId, type Site } from '../life/encounters.ts';
import { taught } from '../life/quests/firstDays.ts';
import { stageAt } from '../places.ts';
import { Keepsakes } from './encounters/keepsakes.ts';
import { SCENES } from './encounters/scenes.ts';
import { Stage } from './encounters/stage.ts';
import { Hands } from './gali/hands.ts';
import { declare, othersBusy } from './missions/busy.ts';
import type { Point, System, World } from './world.ts';

/** Pixels around him in which something can be set up, on foot and riding. */
const RANGE = { walking: 520, riding: 760 } as const;
/** Outside the picture by this much, so that nobody ever appears out of the air. */
const HIDDEN = 70;
/** Close enough to be called. */
const HAIL = 165;
/** Seconds outdoors before anything may happen, and between two looks around. */
const SETTLE = 5;
const LOOK = 0.7;
/** Seconds out of sight after which everybody packs up: after they have met, and before. */
const PATIENCE = { met: 4, waiting: 30 } as const;
const GONE = 900;
/** How much of his way has to point at a place for it to be on his way. Nobody turns a scooter round for a rumour. */
const AHEAD = { walking: 0.75, riding: 0.92 } as const;
/** Room that a bull needs for its opinions. */
const CATTLE = 95;

const outside = ({ worldView: { x, y, width, height } }: Phaser.Cameras.Scene2D.Camera, at: Point, margin: number): boolean =>
  at.x < x - margin || at.x > x + width + margin || at.y < y - margin || at.y > y + height + margin;

/** Picks what happens to him in the street, sets it up round the corner, and clears it away again. */
export function createEncounters(world: World): System {
  let keepsakes: Keepsakes;
  let hands: Hands;
  let playing: { id: EncounterId; stage: Stage; met: boolean; unseen: number } | null = null;
  let [outdoors, look] = [0, 0];

  const camera = (): Phaser.Cameras.Scene2D.Camera => world.scene.cameras.main;
  const about = (): boolean => world.state.zone === 'street' && world.player.visible && stageAt(world.player.x, world.player.y) === null;

  /** A bull on the footpath already is an encounter. */
  function grazed({ x, y }: Point): boolean {
    return world.scene.children.list.some(child => {
      const { texture, x: left, y: feet } = child as Phaser.GameObjects.Image;
      return (texture?.key === 'bull' || texture?.key === 'cow') && Math.abs(left - x) < CATTLE && Math.abs(feet - y) < 40;
    });
  }

  /** Ground just out of sight, nearest first and, when he is going somewhere, on his way. */
  function near(): Site[] {
    const { player, state, motion } = world;
    const [vx, vy] = state.riding ? [motion.vx, motion.vy] : [player.body!.velocity.x, player.body!.velocity.y];
    const speed = Math.hypot(vx, vy);
    const how = state.riding ? 'riding' : 'walking';
    return SITES.map(site => ({ site, dx: site.x - player.x, dy: site.y - player.y }))
      .map(({ site, dx, dy }) => ({ site, away: Math.hypot(dx, dy), ahead: speed ? (dx * vx + dy * vy) / speed / Math.hypot(dx, dy) : 1 }))
      .filter(({ site, away, ahead }) => away < RANGE[how] && ahead > AHEAD[how] && outside(camera(), site, HIDDEN) && !grazed(site))
      .sort((a, b) => a.away - b.away)
      .map(({ site }) => site);
  }

  function set(id: EncounterId, at: Point): void {
    clear();
    playing = { id, stage: new Stage(world, hands, id, SCENES[id], at), met: false, unseen: 0 };
    world.track('encounter', { title: 'Something is going on', detail: PLANS[id].rumour, icon: 'eye', target: { x: at.x, y: at.y }, order: 14, offer: true });
  }

  function clear(): void {
    playing?.stage.destroy();
    playing = null;
  }

  function lookAround(dt: number): void {
    outdoors = about() ? outdoors + dt : 0;
    if (outdoors < SETTLE || !world.free || (look -= dt) > 0) return;
    look = LOOK;
    // His first order comes before the first stranger, unless it takes him all morning.
    if (!ready(world.state) || othersBusy(world, 'encounter') || (!taught(world.state, 'order') && world.state.minuteOfDay < 600)) return;
    const pick = choose(world.state, near());
    if (pick) set(pick.id, pick.site);
  }

  function follow(dt: number): void {
    const { stage, id, met } = playing!;
    stage.update(dt);
    if (!playing) return;
    const { focus } = stage;
    const away = Math.hypot(focus.x - world.player.x, focus.y - world.player.y);
    if (!met && away < HAIL && !outside(camera(), focus, -12) && world.free) {
      playing.met = true;
      world.track('encounter', null);
      world.apply(state => meet(state, id));
      stage.hail();
    }
    playing.unseen = outside(camera(), focus, HIDDEN) ? playing.unseen + dt : 0;
    const late = !met && delivering(world.state) && !PLANS[id].passing && outside(camera(), focus, HIDDEN);
    if (away > GONE || late || playing.unseen > (met ? PATIENCE.met : PATIENCE.waiting)) clear();
  }

  return {
    create() {
      registerAtlas(world.scene, PEOPLE_ATLAS, encounterPeople, 512);
      registerAtlas(world.scene, PROPS_ATLAS, encounterProps, 512);
      hands = new Hands(world);
      declare(world, 'encounter', () => !!playing?.met);
      keepsakes = new Keepsakes(world);
      outdoors = 0;
    },
    update(dt) {
      hands.update(dt);
      keepsakes.update();
      if (playing) follow(dt);
      else lookAround(dt);
    },
    time() {
      const next = deliverLetters(world.state);
      if (next === world.state) return;
      world.apply(() => next);
      world.audio.cue('message');
    },
    light() {
      playing?.stage.relight();
    },
    /** Sets one of them up at the nearest ground that suits it, whatever the day. */
    command(action, arg) {
      if (action !== 'encounter:stage' || !arg || !(arg in PLANS)) return false;
      const { x, y } = world.player;
      set(arg as EncounterId, SITES.filter(({ ground }) => ground.some(one => PLANS[arg as EncounterId].at.includes(one)))
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]);
      return true;
    },
    destroy() {
      clear();
      keepsakes.destroy();
    },
  };
}
