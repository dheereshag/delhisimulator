import { lightAt } from '../light.ts';
import { overnight } from '../life/farm/night.ts';
import { has, nameHouse } from '../life/farm/house.ts';
import { mark, plotStep } from '../life/farm/plot.ts';
import { roadStep } from '../life/farm/road.ts';
import { litresCarried, setLitres } from '../life/farm/water.ts';
import { farmOf, patchFarm } from '../life/farm.ts';
import { markLine, type FieldId } from '../life/farm/acres.ts';
import { buyGear, leaveOn, turnDial, type Buy } from '../life/farm/gear.ts';
import { payPenalty, visitor } from '../life/farm/hook.ts';
import { applyForLine, dark, payFarmBill } from '../life/farm/power.ts';
import type { AcreId } from '../art/country/acres.ts';
import { MARKET_ROAD } from '../surface.ts';
import { STAGES, stageAt } from '../places.ts';
import { powerCut, skyAt } from '../weather.ts';
import { animals } from './country/animals.ts';
import { building } from './country/building.ts';
import { Compass } from './country/compass.ts';
import { Exits } from './country/exits.ts';
import { farmland } from './country/farmland.ts';
import { fieldwork } from './country/fieldwork.ts';
import { flocks } from './country/flocks.ts';
import { flood } from './country/flood.ts';
import { Folk } from './country/folk.ts';
import { Highway } from './country/highway.ts';
import type { Land, Part } from './country/land.ts';
import { living } from './country/living.ts';
import { marketplace } from './country/market.ts';
import { Painter } from './country/painter.ts';
import { pastimes } from './country/pastimes.ts';
import { plotCase } from './country/plotcase.ts';
import { roadCase } from './country/roadcase.ts';
import { Stage } from './country/stage.ts';
import { Talk } from './country/talk.ts';
import { tollCow } from './country/tollCow.ts';
import { Tractor } from './country/tractor.ts';
import { Train } from './country/train.ts';
import { buildWayOut } from './country/wayout.ts';
import { wayside } from './country/wayside.ts';
import { wells } from './country/wells.ts';
import { Works } from './country/work/task.ts';
import { Hands } from './gali/hands.ts';
import type { SimState } from '../types.ts';
import type { Point, System, World } from './world.ts';

const [LEFT, TOP, WIDE, TALL] = STAGES.country.rect;
/** East of this on the market road, somebody begins to paint two villages. */
const WITHIN = 1350;

/** Seconds between two looks at what wants doing. */
const LOOK_AGAIN = 0.5;
/** Nobody drives into the villages while there is no road to drive on. */
const ROADWORKS = ['digging', 'roller', 'opening'];

/** Everything that goes on out there. */
function life(land: Land): Part[] {
  const tractor = new Tractor(land);
  return [tractor, fieldwork(land, tractor), marketplace(land, tractor), roadCase(land), plotCase(land), building(land), living(land), animals(land), tollCow(land), flocks(land), wayside(land), pastimes(land), wells(land), flood(land), farmland(land)];
}

/** Everything out there, once he has been near it. */
interface Built { land: Land; highway: Highway; train: Train; parts: readonly Part[] }

/** The road out of the city, and everything at the end of it. */
export function createCountry(world: World): System {
  let painter: Painter;
  let exits: Exits;
  let wayOut: ReturnType<typeof buildWayOut>;
  let compass: Compass;
  let built: Built | null = null;
  let inside = false;
  let lookIn = 0;

  const indoors = (): boolean => stageAt(world.player.x, world.player.y) === 'farmhouse';
  const here = (): boolean => {
    const { x, y } = world.player;
    return x >= LEFT && x <= LEFT + WIDE && y >= TOP && y <= TOP + TALL;
  };

  function build(): Built {
    painter.finish();
    const talk = new Talk(world);
    const land: Land = { world, exits, talk, stage: new Stage(world), folk: new Folk(world, talk), works: new Works(world), hands: new Hands(world) };
    const parts = life(land);
    built = { land, parts, highway: new Highway(world, () => onTheRoad(parts), () => land.stage.closed || ROADWORKS.includes(roadStep(world.state))), train: new Train(world) };
    light();
    return built;
  }

  /** Tractors, a cow, and whatever he has left standing there himself. */
  const onTheRoad = (parts: readonly Part[]): Point[] =>
    [...parts.flatMap(part => part.inTheWay?.() ?? []), ...(world.state.riding || world.state.pushing ? [] : [world.scooter])];

  function light(): void {
    if (!built) return;
    const { day, minuteOfDay } = world.state;
    const { lamps } = lightAt(day, minuteOfDay, skyAt(day, minuteOfDay));
    const power = powerCut(day, minuteOfDay) || dark(world.state) ? 0 : lamps;
    built.land.stage.light(power);
    built.highway.light(lamps);
    built.train.light(lamps);
    for (const part of built.parts) part.light?.(power);
  }

  function refresh({ land, parts }: Built): void {
    land.stage.refresh();
    for (const part of parts) part.refresh?.();
    if (inside) compass.show();
  }

  function arrive(): void {
    inside = true;
    const now = built ?? build();
    refresh(now);
    now.land.folk.settle();
    now.highway.fill();
    if (!farmOf(world.state).cameOn) world.apply(state => patchFarm(state, { cameOn: state.day }));
    wayOut.hint();
  }

  function leave(): void {
    inside = false;
    compass.hide();
    built?.land.works.drop();
    for (const part of built?.parts ?? []) part.leave?.();
    built?.land.hands.drop();
    built?.highway.hide();
    built?.train.hide();
  }

  function live({ land, highway, train, parts }: Built, dt: number): void {
    if ((lookIn -= dt) < 0) {
      lookIn = LOOK_AGAIN;
      compass.show();
    }
    land.works.update(dt);
    land.hands.update(dt);
    land.stage.update(dt);
    land.folk.update(dt);
    for (const part of parts) part.update?.(dt);
    highway.update(dt);
    train.update(dt);
  }

  /** Told as `field:what`. */
  const split = (arg: string): [AcreId, string] => arg.split(':') as [AcreId, string];

  const COMMANDS: Record<string, (state: SimState, arg: string) => SimState> = {
    'farm:deed': (state, arg) => markLine(state, split(arg)[0] as FieldId, split(arg)[1]),
    'farm:gear': (state, arg) => buyGear(state, split(arg)[0], split(arg)[1] as Buy),
    'farm:dial': (state, arg) => turnDial(state, split(arg)[0], Number(split(arg)[1])),
    'farm:tonight': (state, arg) => leaveOn(state, split(arg)[0], split(arg)[1] === 'on'),
    'farm:join': applyForLine,
    'farm:bill': payFarmBill,
    'farm:penalty': state => visitor(state)?.notice ? payPenalty(state) : state,
    'farm:mark': (state, label) => plotStep(state) === 'papers' ? mark(state, label) : state,
    'farm:name': (state, name) => has(state, 'room') ? nameHouse(state, name) : state,
  };

  /** From the phone, which knows nothing about how any of it is done. */
  function command(action: string, arg: string): boolean {
    if (!(action in COMMANDS)) return false;
    const step = plotStep(world.state);
    world.apply(state => COMMANDS[action](state, arg));
    if (built) refresh(built);
    if (plotStep(world.state) !== step) world.toast('Two lines that do not agree', { text: 'The village accountant keeps the register. His coat is on his chair. He is not.', tone: 'good' });
    return true;
  }

  return {
    command: (action, arg = '') => command(action, arg),
    create() {
      painter = new Painter(world);
      exits = new Exits(world, () => { if (here()) arrive(); });
      compass = new Compass(world);
      wayOut = buildWayOut(world, exits);
      world.apply(overnight);
      wayOut.hint();
    },
    update(dt) {
      const now = here();
      if (now !== inside) now ? arrive() : leave();
      // Only out here does anybody carry buckets. He has no place in the world yet when all this is created.
      else if (!now && litresCarried(world.state)) world.apply(state => setLitres(state, 0));
      exits.update(now);
      if (now) return live(built!, dt);
      // The game was saved in there, and nobody has put up the walls yet.
      if (!built && indoors()) return refresh(build());
      const { x, y } = world.player;
      if (x > WITHIN && y > MARKET_ROAD.top - 40 && y < MARKET_ROAD.footpath) painter.prepare();
    },
    time(before) {
      if (before.day !== world.state.day) {
        world.apply(overnight);
        if (inside) painter.finish();
        wayOut.hint();
        compass.morning();
      }
      if (built && (inside || indoors())) refresh(built);
    },
    light,
    destroy() {
      compass.hide();
      for (const part of built?.parts ?? []) part.destroy?.();
      built?.land.stage.destroy();
      built?.highway.destroy();
      built = null;
      inside = false;
    },
  };
}
