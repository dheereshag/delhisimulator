import type Phaser from 'phaser';
import { owns, type ItemId } from '../../life/flat.ts';
import {
  boilKettle, coldWater, comb, combed, dishes, drooping, dust, eatLeftovers, findOf, kettleReady, leftovers, PLATE, plantStage, sitDown, spoiled, sweep, thirsty, washUp, waterPlant,
} from '../../life/flat/pastimes.ts';
import { jobsLeft, LINES, RATES } from '../../life/flat/typing.ts';
import { hasPower } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import type { Hands } from '../gali/hands.ts';
import type { Point, Spot, World } from '../world.ts';
import type { Dirt } from './dirt.ts';
import type { Furnishings } from './furnish.ts';
import type { FixtureId, Layout, Standing } from './layout.ts';
import { COMBED, FINDS, GROWN, pick, RESTED } from './lines.ts';
import type { SmallLife } from './smallLife.ts';

const TOP_WAGE = LINES * RATES.line + RATES.quick;
/** Seen from behind, sitting. */
const SEATED = 12;

const plural = (count: number, one: string): string => `${count} ${one}${count === 1 ? '' : 's'}`;

/** Everything in the room that E works on because he bought it. */
export class Deeds {
  private readonly spots: Spot[] = [];
  /** He is down in the bean bag, and somebody has to get him up again. */
  private seated = false;
  /** The broom is out of its corner. */
  private sweeping = false;

  constructor(
    private readonly world: World, private readonly layout: Layout, private readonly furniture: Furnishings,
    private readonly hands: Hands, private readonly dirt: Dirt, private readonly small: SmallLife,
  ) {
    this.fixture('guitar', () => 'Play the guitar · 15 min', () => this.show('guitar'));
    this.fixture('bookshelf', () => 'Read a page · 10 min', () => this.show('books'));
    this.fixture('photos', () => 'Look at the postcards', () => this.show('photos'));
    this.fixture('almanac', () => 'Calendar', () => this.show('almanac'));
    this.fixture('mirror', () => combed(world.state) ? null : 'Comb your hair · 2 min', () => this.comb());
    this.fixture('plant', () => thirsty(world.state) ? 'Water the plant' : null, () => this.water());
    this.fixture('fridge', () => 'Fridge', () => this.openFridge());
    this.fixture('beanbag', () => 'Sit down', () => this.sit());
    this.fixture('tv', () => owns(world.state, 'beanbag') ? null : 'Television', () => this.watch());
    this.spot('dishes', layout.places.dishes.spot!, () => dishes(world.state) ? `Wash up · ${plural(dishes(world.state), 'plate')} · 5 min` : null, () => this.washUp());
    this.spot('kettle', layout.kettle.spot, () => kettleReady(world.state) ? 'Kettle · 2 min · +2 HP' : null, () => this.boil());
    this.spot('home-pc', layout.desk, () => owns(world.state, 'pc') ? 'Computer' : null, () => this.sitAtDesk());
    this.spot('dust', this.dustPoint, () => owns(world.state, 'broom') && dust(world.state) ? 'Sweep · 5 min' : null, () => this.sweep(), 11);
  }

  private spot(id: string, at: Point & { radius?: number }, prompt: () => string | null, use: () => void, radius = at.radius ?? 10): void {
    this.spots.push(this.world.addSpot({ id, at, radius, prompt, use }));
  }

  private fixture(id: FixtureId, prompt: () => string | null, use: () => void): void {
    const at = this.layout.places[id].spot as Standing;
    this.spot('home-' + id, at, () => owns(this.world.state, id as ItemId) ? prompt() : null, use);
  }

  /** Moves with whichever patch of dust is nearest. */
  private get dustPoint(): Point {
    const { small } = this;
    return { get x() { return small.nearestDust.x; }, get y() { return small.nearestDust.y + 3; } };
  }

  private show(view: 'guitar' | 'books' | 'photos' | 'almanac'): void {
    this.world.hud({ type: 'home', view });
  }

  // --- With his hands ---

  private comb(): void {
    this.hands.start({ work: { verb: 'turns', count: 5 }, done: () => {
      this.world.apply(comb);
      this.world.float('+2 Fun');
      this.world.speak(pick(COMBED), 2600);
    } });
  }

  private water(): void {
    const { world, layout: { places: { plant } } } = this;
    const before = plantStage(world.state);
    const wasDry = drooping(world.state);
    this.hands.start({
      work: { verb: 'hold', seconds: 1 },
      along: () => { if (Math.random() < 0.4) this.dirt.drip(plant.x + 11, plant.y - 12); },
      done: () => {
        world.apply(waterPlant);
        this.small.settle();
        world.audio.cue('pour', { volume: 0.06 });
        const stage = plantStage(world.state);
        if (stage > before) {
          world.audio.cue('level-up', { volume: 0.05, rate: 1.4 });
          world.toast('Your plant has grown', { text: `${plural(world.state.life.flat.plant.sips, 'watering')} so far. It never asks how your day was, but it listens.`, tone: 'good', icon: 'furniture' });
        }
        world.speak(stage > before ? GROWN[stage] : wasDry ? 'Sorry. Work. You know how it is. You do not know how it is.' : pick(['There. We are both hydrated.', 'Drink. Grow. One of us should.', 'I read that they like conversation. So. Traffic was bad.']), 3200);
      },
    });
  }

  private sweep(): void {
    const { world, small } = this;
    const found = findOf(world.state.day);
    const cash = world.state.balanceInr;
    const from = { x: world.player.x, y: world.player.y };
    this.sweeping = true;
    this.hands.start({
      work: { verb: 'turns', count: 4 + dust(world.state) }, from, to: small.farthestDust(from),
      along: (progress, { last }) => {
        small.swept(progress);
        this.swing(last === 'left' ? -1 : 1);
      },
      done: () => {
        world.apply(sweep);
        small.settle();
        world.audio.cue(found === 'coin' ? 'coin' : 'whoosh', { volume: 0.08 });
        if (world.state.balanceInr > cash) world.float(`+₹${world.state.balanceInr - cash}`, 'gold');
        world.speak(FINDS[found], 3200);
      },
    });
  }

  /** The broom goes where his hands go. */
  private swing(side: number): void {
    const { world: { player }, dirt } = this;
    this.furniture.get('broom')?.setPosition(Math.round(player.x) + side * 9, Math.round(player.y) + 1).setFlipX(side < 0).setDepth(player.y + 1);
    if (Math.random() < 0.15) dirt.puff(player.x + side * 11, player.y, 2);
  }

  /** Back into its corner, whether or not he has finished. */
  update(): void {
    if (!this.sweeping || this.hands.busy) return;
    this.sweeping = false;
    const { x, y } = this.layout.places.broom;
    this.furniture.get('broom')?.setPosition(x, y).setFlipX(false).setDepth(y);
    this.small.settle();
  }

  private washUp(): void {
    const { world, layout: { places: { dishes: { x, y } } } } = this;
    this.hands.start({
      work: { verb: 'turns', count: 2 + 2 * dishes(world.state) },
      along: () => { if (Math.random() < 0.25) this.dirt.drip(x + Math.random() * 8 - 4, y - 5); },
      done: () => {
        world.apply(washUp);
        this.small.settle();
        world.audio.cue('clank', { volume: 0.06, rate: 1.6 });
        world.speak('Clean. The flies have been informed.', 2400);
      },
    });
  }

  private boil(): void {
    const { world, layout: { kettle } } = this;
    if (!hasPower(world.state)) return world.speak('No power. It is a jug now.', 2400);
    world.occupy(true);
    world.audio.cue('sizzle', { volume: 0.05, rate: 1.3 });
    world.scene.time.addEvent({ delay: 130, repeat: 14, callback: () => this.dirt.steam(kettle.x, kettle.y) });
    world.scene.time.delayedCall(1700, () => {
      world.occupy(false);
      world.apply(boilKettle);
      world.audio.cue('slurp', { volume: 0.1 });
      world.float('+2 HP');
      world.speak(pick(['Tea. No gas, no queue, no gossip. Something is missing.', 'It clicked. That click is the sound of a man with a plug.', 'Hot. It has made it extremely hot.']), 2800);
    });
  }

  // --- Sitting down ---

  private openFridge(): void {
    const { world } = this;
    const door = this.furniture.get('fridge');
    door?.setFrame(1);
    world.audio.cue('tick', { volume: 0.08, rate: 0.7 });
    const [plate] = leftovers(world.state);
    const options: MenuOption[] = [];
    if (plate) options.push(spoiled(world.state, plate) ? { id: 'eat', label: 'Throw out the old lentils', icon: 'plate' } : { id: 'eat', label: `Yesterday’s lentils · ${PLATE.minutes} min · +${PLATE.hp} HP`, icon: 'plate' });
    options.push({ id: 'water', label: world.state.life.flat.coldOn === world.state.day ? 'Cold water, again' : 'Cold water · once a day · Energy', icon: 'coldwater' });
    world.menu({ title: this.inside(), options }, id => {
      door?.setFrame(0);
      if (id === 'eat') this.eatCold(spoiled(world.state, plate));
      else this.drinkCold();
    }, { cancel: 'Shut it', onCancel: () => door?.setFrame(0) });
  }

  private inside(): string {
    const { state } = this.world;
    const light = hasPower(state) ? 'a light that works' : 'no light, because there is no power';
    const plates = leftovers(state).length;
    return plates ? `${plural(plates, 'plate')} of lentils, and ${light}.` : `A bottle, half a lemon, and ${light}. Cook lentils and rice, and there will be a second plate.`;
  }

  private eatCold(bad: boolean): void {
    const { world } = this;
    world.apply(eatLeftovers);
    world.audio.cue(bad ? 'whoosh' : 'crunch', { volume: 0.09 });
    if (!bad) world.float(`+${PLATE.hp} HP`);
    world.speak(bad ? 'It had grown a beard. We have parted as friends.' : 'Better on the second day. Like most of us.', 2800);
  }

  private drinkCold(): void {
    const { world } = this;
    const again = world.state.life.flat.coldOn === world.state.day;
    world.apply(coldWater);
    world.audio.cue('slurp', { volume: 0.09 });
    world.speak(again ? 'Still water. Still cold.' : 'Oh. Oh, that is what money is for.', 2400);
  }

  private sit(): void {
    const { world, layout: { places: { beanbag: { x, y } } } } = this;
    this.seated = true;
    world.occupy(true);
    this.furniture.get('beanbag')?.setFrame(1);
    world.player.setPosition(x, y - 3).setFrame(SEATED).setDepth(y + 1);
    world.audio.cue('whoosh', { volume: 0.05, rate: 0.7 });
    const options: MenuOption[] = [
      { id: 'rest', label: 'Do nothing · 20 min · +5 Energy', icon: 'beanbag' },
    ];
    if (owns(world.state, 'tv')) options.push({ id: 'tv', label: 'Watch television · 10 min · Fun', icon: 'television' });
    world.menu({ title: 'It has closed around me like an opinion.', options }, id => {
      if (id === 'tv') return this.watch();
      world.pass(sitDown, () => {
        this.getUp();
        world.speak(pick(RESTED), 2800);
      });
    }, { cancel: 'Get up', onCancel: () => this.getUp() });
  }

  private watch(): void {
    if (hasPower(this.world.state)) return this.world.hud({ type: 'home', view: 'tv' });
    this.getUp();
    this.world.speak('No power. We are all watching the same thing now.', 2600);
  }

  /** Forwards, on to his knees, and then with one hand on the wall. */
  getUp(): void {
    if (!this.seated) return;
    this.seated = false;
    const { world, layout: { places: { beanbag: { x, y } } } } = this;
    this.furniture.get('beanbag')?.setFrame(0);
    world.occupy(false);
    world.player.setFrame(0);
    (world.player.body as Phaser.Physics.Arcade.Body).reset(x - 1, y + 9);
  }

  private sitAtDesk(): void {
    const { world } = this;
    if (!hasPower(world.state)) return world.speak('No power. The lights inside it have gone out. So have mine.', 2600);
    const left = jobsLeft(world.state);
    world.menu({ title: 'The fan inside it starts, like a small aeroplane with doubts.', options: [
      { id: 'typing', label: left ? `Typing job · 25 min · up to ₹${TOP_WAGE}` : 'Typing jobs · none until tomorrow', disabled: !left, icon: 'cash' },
      { id: 'study', label: 'Study · 30 min · Smarts', icon: 'study' },
    ] }, id => world.hud(id === 'typing' ? { type: 'home', view: 'typing' } : { type: 'desk', mode: 'study' }));
  }

  destroy(): void {
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}
