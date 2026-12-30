import { blueGate, gulmohar, towerBoard, villa } from '../../art/homes/fronts.ts';
import { doorOf } from '../../art/homes/plan.ts';
import { FRONTS, PLOTS, place, ROWS } from '../../art/enclave/plan.ts';
import type { Piece } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';
import { holding } from '../../life/loans.ts';
import { deedOf, heldOf, HOMES, liftMood, MARKET, meetingAt, note, propertyOf, saluted, today, type Held, type MarketId } from '../../life/property.ts';
import { registerSprite } from '../../textures.ts';
import { advanceMinutes } from '../../simulation.ts';
import { changeNeeds } from '../../life/needs.ts';
import { dayRoll } from '../../weather.ts';
import { DEPTH_GLOW } from '../depth.ts';
import { pass, perform } from '../office/script.ts';
import type { SimState } from '../../types.ts';
import type { Point, World } from '../world.ts';
import { prop } from './kit.ts';

/** What the way up costs him, on top of the door. */
type Wait = (state: SimState) => SimState;
const GUARD = { at: { x: 868, y: 1868 }, name: 'Bahadur, the guard' } as const;
const STUCK = [
  'The lift has stopped between two and three. It does this when it wants to be noticed.', 'There is a sign: capacity 4 persons or 1 fridge. I have been read as a fridge.', 'A voice from above: “Press the button nicely.” I press it nicely.', 'It moves. We do not talk about it.',
];

/** The buildings with his possible front doors in them, and the way in and out of the ones that are his. */
export class FrontDoors {
  private readonly nights: Phaser.GameObjects.Image[] = [];
  private readonly locks = new Map<MarketId, Phaser.GameObjects.Image>();
  /** Every plot in the Enclave has its own door, and he may buy one while the street stands. */
  private readonly steps = new Map<MarketId, Point>();

  constructor(private readonly world: World, private readonly enter: (home: MarketId) => void) {
    this.stand('blue-gate', blueGate, { x: 288, y: 1004 });
    this.stand('gulmohar', gulmohar, { x: 1922, y: 1004 });
    this.stand('tower-board', towerBoard, { x: 1058, y: 1884 });
    PLOTS.forEach(({ id }, i) => this.stand(id, villa(i, FRONTS[id].w), place({ x: FRONTS[id].x + FRONTS[id].w / 2, y: ROWS.fronts })));
    for (const home of MARKET) this.door(home);
  }

  private stand(name: string, piece: Piece, at: Point): void {
    const { world, nights } = this;
    const key = 'homes-front-' + name;
    registerSprite(world.scene, key, piece);
    const house = world.scene.add.image(at.x, at.y, key).setOrigin(0.5, 1).setDepth(at.y - 6);
    if (piece.shade) world.shadow(house);
    for (const [x, y, w, h] of piece.solid ?? []) world.addWall([at.x + x, at.y + y, w, h]);
    for (const { x, y, scale, tint } of piece.lamps ?? []) world.glow(at.x + x, at.y + y, scale, { tint });
    const { lit } = piece;
    if (!lit) return;
    registerSprite(world.scene, key + '-lit', { w: piece.w, h: piece.h, draw: (p: Pix) => lit(p) });
    nights.push(world.scene.add.image(at.x, at.y, key + '-lit').setOrigin(0.5, 1).setDepth(DEPTH_GLOW).setAlpha(0));
  }

  private held(home: MarketId): Held | null {
    return heldOf(this.world.state, home);
  }

  private locked({ home, how, since }: Held): boolean {
    return how === 'own' && holding(this.world.state, deedOf(home, since)) !== 'his';
  }

  private door(home: MarketId): void {
    const { world } = this;
    const at = { ...doorOf(home, this.held(home)?.listing ?? '').door };
    this.steps.set(home, at);
    world.addSpot({
      id: 'homes-door-' + home, at, radius: 18, first: true,
      prompt: () => {
        const held = this.held(home);
        if (!held || meetingAt(world.state)?.home === home) return null;
        return this.locked(held) ? 'Read the notice on the door' : `Go in · ${HOMES[home].name}`;
      },
      use: () => this.knock(home),
    });
  }

  private knock(home: MarketId): void {
    const { world } = this;
    const held = this.held(home)!;
    if (this.locked(held)) return world.speak('Property of Yamuna Bank until further notice. My own slippers are on the other side of it.', 4600);
    if (home === 'flat') return this.throughTheGate(wait => this.goIn(home, wait));
    this.goIn(home);
  }

  private goIn(home: MarketId, wait: Wait = state => state): void {
    this.world.audio.play('doorOpen');
    pass(this.world, wait, () => this.enter(home));
  }

  /** Bahadur has an opinion of everybody, and gives it a uniform after three weeks. */
  private throughTheGate(then: (wait?: Wait) => void): void {
    const { world } = this;
    const { state } = world;
    if (today(state, 'gate')) return this.lift(then);
    const known = saluted(state);
    world.apply(next => note(next, 'gate'));
    const first = known && propertyOf(state).did.saluted === undefined;
    if (first) world.apply(next => changeNeeds(note(next, 'saluted'), { fun: 8 }));
    const says = first ? ['Good day, SIR.', 'He has saluted. He has never saluted. I looked behind me, and there was nobody there.']
      : known ? ['Good day, sir. The lift is in a mood.'] : ['Which flat? Whom are you visiting?', 'Myself.'];
    perform(world, says.map((text, i) => i ? { text } : { text, by: GUARD }), () => this.lift(then));
  }

  private lift(then: (wait?: Wait) => void): void {
    const { world } = this;
    const { state } = world;
    const mood = liftMood(state, dayRoll(state.day * 31 + Math.floor(state.minuteOfDay / 20), 77));
    if (mood === 'good') return then();
    if (mood === 'slow') {
      world.speak('It is thinking about it. Third floor. Third floor. Please.', 2400);
      return then(next => advanceMinutes(next, 3));
    }
    world.audio.cue('clank');
    perform(world, STUCK.map(text => ({ text })), () => then(next => changeNeeds(advanceMinutes(next, 14), { fun: -3 })));
  }

  light(day: number): void {
    for (const night of this.nights) night.setAlpha(1 - day);
  }

  /** Where his doors are, and a brass padlock on the door for as long as the bank has the keys. */
  update(): void {
    for (const home of MARKET) {
      const held = this.held(home);
      if (held) Object.assign(this.steps.get(home)!, doorOf(home, held.listing).door);
      const shut = !!held && this.locked(held);
      if (shut === this.locks.has(home)) continue;
      this.locks.get(home)?.destroy();
      this.locks.delete(home);
      if (!held || !shut) continue;
      const { x, y } = doorOf(home, held.listing).door;
      this.locks.set(home, prop(this.world, 'homes-lock', { x, y: y - 22 }, y + 1));
    }
  }
}
