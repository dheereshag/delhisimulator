import type { CastId } from '../../art/gig/cast.ts';
import { floorThings } from '../../art/furniture/things.ts';
import { doorOf, LEVEL } from '../../art/homes/plan.ts';
import { rupees } from '../../format.ts';
import { befriend } from '../../life/social.ts';
import {
  agree, CHECK_IDS, CHECKS, closed, FAULTS, forget, listingOf, LISTINGS, meetingAt, patchProperty, payToken, propertyOf, rentOf, reveals, SHOWS, TOKEN, TRIES, asking, type CheckId, type Listing, type MarketId,
} from '../../life/property.ts';
import { play, resume, saved, sit, type Bargain, type Move } from '../../life/property/bargain.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { Viewed } from '../../life/property/slice.ts';
import { STAGES } from '../../places.ts';
import { advanceMinutes } from '../../simulation.ts';
import { registerSprite } from '../../textures.ts';
import { dayRoll } from '../../weather.ts';
import { Standing, type Clutter } from '../garage/props.ts';
import type { Hands } from '../gali/hands.ts';
import type { Bystander } from '../gig/bystander.ts';
import { pass, perform } from '../office/script.ts';
import type { Point, World } from '../world.ts';
import { homeAt, type Interiors } from './interiors.ts';
import { BITTU, bittu, lines, person, prop, type Oddment } from './kit.ts';
import { dwelling, empty } from './shell.ts';

const SELLERS: Record<Listing['seller']['cast'], CastId> = { widow: 'pillai', dealer: 'bunty', son: 'dev', colonel: 'colonel', builder: 'vikram' };
const PROOF: Partial<Record<CheckId, Oddment>> = { wall: 'homes-damp', switches: 'homes-scorch', ceiling: 'homes-puddle', floor: 'homes-pillar', tap: 'homes-puddle' };
const LOUD = ['And now please look over THERE, at the light. What a light.', 'Behind me? Nothing is behind me. I am a man with nothing behind him.'];

/** Where each thing is that he can try, in any home. */
function placeOf(home: MarketId, check: CheckId): Point {
  const { targets, middle, washroom, door, layout } = dwelling(home);
  const [left, wide] = [targets.laptop.x, middle.x];
  const spots: Record<CheckId, Point> = {
    wall: { x: left - 8, y: door.y - 100 }, tap: { x: washroom.x + 54, y: washroom.y + 50 }, window: targets.window, floor: { x: wide + 20, y: door.y - 34 }, switches: targets.light_switch, ceiling: { x: layout.places.broom.x - 7, y: layout.places.broom.y + 6 },
  };
  return spots[check];
}

/** One visit to somebody else’s home, with a man in a purple jacket in front of the one thing one should see. */
export class Viewing {
  private clutter: Clutter | null = null;
  private man: Bystander | null = null;
  private seller: Bystander | null = null;
  private outside: { listing: string; man: Bystander; scooter: Standing } | null = null;
  private table: Bargain | null = null;
  /** The same table, while he looks at one more thing. */
  private paused: { table: Bargain; found: readonly string[] } | null = null;

  constructor(private readonly world: World, private readonly hands: Hands, private readonly interiors: Interiors) {
    world.addSpot({
      id: 'homes-bittu', at: this.kerb, radius: 26, first: true, speaker: BITTU,
      prompt: () => this.waiting ? `Look at it with Bittu · ${this.waiting.address}` : null, use: () => this.begin(this.waiting!),
    });
    const { visit } = propertyOf(world.state);
    const listing = visit && listingOf(visit);
    if (listing) this.build(listing);
  }

  /** He moves with the appointment. */
  private readonly kerb: Point = { x: 0, y: -900 };

  private get waiting(): Listing | null {
    const { state } = this.world;
    const listing = meetingAt(state);
    if (!listing || propertyOf(state).visit || propertyOf(state).deal || closed(state, listing)) return null;
    return state.minuteOfDay >= SHOWS.from && state.minuteOfDay < SHOWS.to ? listing : null;
  }

  update(dt: number): void {
    const { waiting, outside } = this;
    this.checkWhere();
    if (waiting?.id !== outside?.listing) this.appear(waiting);
    this.outside?.man.update(dt);
    this.man?.update(dt);
    this.seller?.update(dt);
  }

  /** He fainted, or the day has put him somewhere else. Bittu locks up. */
  private checkWhere(): void {
    const { world } = this;
    const listing = this.clutter && listingOf(propertyOf(world.state).visit ?? '');
    if (!listing || world.state.phase !== 'exploring' || homeAt(world.player.x, world.player.y) === listing.home) return;
    this.clear();
    world.apply(state => this.over(state, listing));
  }

  private over(state: SimState, { id }: Listing): SimState {
    return patchProperty(forget(state, 'meet:' + id), { visit: null });
  }

  private appear(listing: Listing | null): void {
    this.outside?.man.destroy();
    this.outside?.scooter.image.destroy();
    this.outside = null;
    if (!listing) return void Object.assign(this.kerb, { x: 0, y: -900 });
    const { door } = doorOf(listing.home, listing.id);
    const side = listing.home === 'floor' ? -1 : 1;
    Object.assign(this.kerb, { x: door.x + side * 18, y: door.y + 10 });
    this.outside = { listing: listing.id, man: bittu(this.world, this.kerb), scooter: new Standing(this.world, 'duffel', 0, { x: this.kerb.x + side * 26, y: this.kerb.y + 4 }, 0.4) };
  }

  // --- Going in ---

  private begin(listing: Listing): void {
    const { world } = this;
    const by = { at: this.kerb, name: BITTU };
    perform(world, lines(by, ['Welcome, welcome. I should tell you that there are three other families, and a pilot.', `“${listing.title}.” I wrote that myself.`]), () =>
      pass(world, state => patchProperty(advanceMinutes(state, 5), { visit: listing.id, viewed: { ...propertyOf(state).viewed, [listing.id]: { ...this.seen(listing), on: state.day, tries: 0 } } }), () => {
        this.build(listing);
        const { door } = dwelling(listing.home);
        // Out of reach of the door, or one E too many after the tour would end the visit.
        world.teleport(door.x, door.y - 24);
        this.tour(listing);
      }));
  }

  private tour({ claims }: Listing): void {
    const { world, man } = this;
    const by = { at: man!.sprite, name: BITTU };
    const said = claims.flatMap(({ says, truth }) => lines(by, [says + '.', '> ' + truth]));
    perform(world, [...said, { text: 'Please, look around. Do not touch the walls.', by }], () => world.toast('The next buyer is on his way', { text: `There is time to try ${TRIES} of 6 things. Whatever is wrong is worth money at the table.`, icon: 'homes' }));
  }

  private build(listing: Listing): void {
    const { world, interiors } = this;
    const clutter = empty(world, interiors, listing.home);
    this.clutter = clutter;
    const cover = placeOf(listing.home, listing.hides);
    this.man = bittu(world, { x: cover.x, y: cover.y + 3 });
    this.fixtures(clutter, listing.home);
    for (const check of CHECK_IDS) this.addCheck(clutter, listing, check);
    for (const id of propertyOf(world.state).viewed[listing.id]?.found ?? []) this.show(listing, CHECK_IDS.find(check => CHECKS[check].fault === id)!);
    clutter.spot({ id: 'homes-talk', at: this.man.sprite, radius: 16, prompt: 'Talk to Bittu', speaker: BITTU, use: () => this.talk(listing) });
    clutter.spot({ id: 'homes-leave', at: dwelling(listing.home).door, radius: 16, prompt: 'Say that you will think about it, and leave', use: () => this.leave(listing) });
  }

  /** The things one can try have to be seen first. Every home has the curtain, and only some have something behind it. */
  private fixtures(clutter: Clutter, home: MarketId): void {
    const { scene } = this.world;
    const wall = STAGES[home].rect[1] + LEVEL.floor;
    this.world.shadow(clutter.image(prop(this.world, 'homes-drape', this.pillarAt(home))), true);
    const hang = (check: CheckId, key: string, y: number): void => void clutter.image(scene.add.image(Math.round(placeOf(home, check).x), y, key, 0).setOrigin(0.5, 1).setDepth(1.1));
    hang('wall', 'calendar', wall - 12);
    hang('switches', 'switch', wall - 12);
    const { x, y } = dwelling(home).layout.places.broom;
    registerSprite(scene, 'flat-broom', floorThings.broom);
    clutter.image(scene.add.image(x, y, 'flat-broom').setOrigin(0.5, 1).setDepth(y));
  }

  private pillarAt(home: MarketId): Point {
    const at = placeOf(home, 'floor');
    return { x: at.x + 24, y: at.y - 8 };
  }

  // --- Looking ---

  private seen({ id }: Listing): Viewed {
    return propertyOf(this.world.state).viewed[id] ?? { on: 0, found: [], checked: [], tries: 0 };
  }

  private addCheck(clutter: Clutter, listing: Listing, check: CheckId): void {
    const at = placeOf(listing.home, check);
    clutter.spot({
      id: 'homes-check-' + check, at, radius: 15,
      prompt: () => {
        const { checked, tries } = this.seen(listing);
        return checked.includes(check) || tries >= TRIES || this.covers(listing, check) ? null : CHECKS[check].label;
      },
      use: () => this.look(listing, check),
    });
  }

  private covers({ hides, home }: Listing, check: CheckId): boolean {
    const at = placeOf(home, check);
    return hides === check && Math.abs(this.man!.sprite.x - at.x) < 6;
  }

  private aside({ harmless }: Listing): void {
    const { world, man } = this;
    const { sprite } = man!;
    const by = { at: sprite, name: BITTU };
    perform(world, [{ text: LOUD[world.state.day % LOUD.length], by }, { text: 'He moves to the side the way a cupboard does.' }, ...(harmless ? [{ text: harmless }] : [])], () => {
      world.scene.tweens.add({ targets: sprite, x: sprite.x + 26, duration: 700, onUpdate: () => sprite.setDepth(sprite.y) });
    });
  }

  private look(listing: Listing, check: CheckId): void {
    const { world } = this;
    const { work, fine } = CHECKS[check];
    this.hands.start({
      work, done: () => {
        const fault = reveals(listing, check);
        world.apply(state => {
          const seen = this.seen(listing);
          const next = { ...seen, tries: seen.tries + 1, checked: [...seen.checked, check], found: fault ? [...seen.found, fault] : seen.found };
          return patchProperty(advanceMinutes(state, 4), { viewed: { ...propertyOf(state).viewed, [listing.id]: next } });
        });
        world.audio.cue(fault ? 'groan' : 'pop');
        if (fault) this.show(listing, check);
        world.speak(fault ? FAULTS[fault].found : fine, 4600);
        if (fault) world.float(FAULTS[fault].name, 'gold');
        if (this.seen(listing).tries >= TRIES) this.hurry();
      },
    });
  }

  private hurry(): void {
    this.world.scene.time.delayedCall(4800, () => {
      if (!this.man) return;
      this.world.audio.cue('phone');
      this.world.shout('The next family is on the stairs. The pilot is parking. Do we sit down, or do we weep later?', this.man.sprite, BITTU, 5000);
    });
  }

  private show({ home }: Listing, check: CheckId): void {
    const id = PROOF[check];
    if (!id || !this.clutter) return;
    const at = placeOf(home, check);
    const wall = STAGES[home].rect[1] + LEVEL.floor;
    const where = check === 'floor' ? this.pillarAt(home) : check === 'wall' ? { x: at.x + 6, y: wall - 4 } : check === 'switches' ? { x: at.x, y: wall - 9 } : { x: at.x, y: at.y - 2 };
    this.clutter.image(prop(this.world, id, where, check === 'floor' ? where.y + 1 : 1.05));
  }

  // --- Talking about it ---

  private talk(listing: Listing): void {
    const { world, man } = this;
    const rent = rentOf(listing);
    const no = closed(world.state, listing);
    const options: MenuOption[] = [
      { id: 'buy', label: `Sit down with the seller · asking ${rupees(asking(listing))}`, icon: 'homes', disabled: !!no },
      { id: 'leave', label: 'Think about it, outside', icon: 'walk' },
    ];
    if (this.covers(listing, listing.hides)) options.unshift({ id: 'aside', label: 'Ask what he is standing in front of', icon: 'next' });
    if (rent) options.splice(-1, 0, { id: 'rent', label: `Rent it · ${rupees(rent)} for 30 days`, icon: 'key', disabled: !!no });
    const answers: Record<string, () => void> = { aside: () => this.aside(listing), buy: () => this.sitDown(listing), rent: () => this.rent(listing), leave: () => this.leave(listing) };
    world.menu({ title: no ? `“${no}. I am crying on the inside.”` : '“So. Is it love, or is it love?”', options }, id => answers[id](), { cancel: 'Keep looking', from: { at: man!.sprite, speaker: BITTU } });
  }

  private rent(listing: Listing): void {
    const { world } = this;
    world.apply(state => agree(state, listing, rentOf(listing), 'rent'));
    world.audio.cue('quest');
    perform(world, lines({ at: this.man!.sprite, name: BITTU }, ['Very wise. Owning is so heavy.', 'One month’s deposit, one month’s rent, half a month for my scooter. It is all in the Homes app.']), () => this.leave(listing));
  }

  private roll(listing: Listing, salt: number): number {
    return dayRoll(this.world.state.day, 300 + salt * 7 + LISTINGS.indexOf(listing) * 101);
  }

  private sitDown(listing: Listing): void {
    const { world, man } = this;
    const { x, y } = dwelling(listing.home).middle;
    this.seller ??= person(world, SELLERS[listing.seller.cast], { x: x - 26, y });
    man!.hop(1);
    perform(world, [{ text: listing.seller.why, by: { at: this.seller.sprite, name: listing.seller.name } }], () => {
      const { found } = this.seen(listing);
      this.table = this.paused ? resume(this.paused.table, listing, this.paused.found, found) : sit(listing, found, salt => this.roll(listing, salt));
      world.occupy(true);
      this.lay(listing);
    });
  }

  private lay(listing: Listing | undefined): void {
    this.world.hud({ type: 'bargain', view: this.table && listing ? { bargain: this.table, seller: listing.seller.name, title: listing.address } : null });
  }

  /** From the sheet on the table. */
  move(move: string): void {
    const { table, world } = this;
    const listing = table && listingOf(table.listing);
    if (!table || !listing) return;
    if (move === 'leave') return this.rise();
    const next = play(table, listing, this.seen(listing).found, move as Move, salt => this.roll(listing, salt));
    world.audio.cue(next.over === 'angry' ? 'groan' : next.price < table.price ? 'tick' : 'tap');
    if (move === 'mum' && next !== table) world.apply(state => befriend(state, 'mom', 5));
    this.table = next;
    if (next.over === 'shaken') return this.shake(listing, next);
    if (next.over === 'angry') world.apply(state => patchProperty(state, { gone: { ...propertyOf(state).gone, [listing.id]: state.day } }));
    this.lay(listing);
  }

  private rise(): void {
    const angry = this.table?.over === 'angry';
    const listing = this.table && listingOf(this.table.listing);
    this.paused = this.table && { table: this.table, found: listing ? this.seen(listing).found : [] };
    this.shut();
    if (angry && listing) this.leave(listing);
  }

  private shake(listing: Listing, table: Bargain): void {
    const { world } = this;
    this.rise();
    world.apply(state => agree(state, listing, table.price, 'own'));
    world.audio.cue('applause');
    world.toast(`Agreed at ${rupees(table.price)}`, { text: saved(table) ? `${rupees(saved(table))} less than he asked.` : 'Not a rupee less than he asked. He is very fond of you.', tone: 'gold', icon: 'homes' });
    this.token(listing);
  }

  private token(listing: Listing): void {
    const { world } = this;
    const poor = world.state.balanceInr < TOKEN;
    world.menu({ title: `“${rupees(TOKEN)} to hold it for you, so that I can forget the pilot.”`, options: [
      { id: 'receipt', label: `Pay, and ask for a dated receipt · ${rupees(TOKEN)} · 25 min`, icon: 'study', disabled: poor },
      { id: 'brothers', label: `Pay. “Paper? Between brothers?” · ${rupees(TOKEN)}`, icon: 'cash', disabled: poor },
    ] }, id => {
      world.apply(state => payToken(state, id === 'receipt'));
      world.audio.play('cash');
      world.speak(id === 'receipt' ? 'Date, name, amount, flat, his signature and mine. He needed three pens to find one that worked.' : 'We are brothers now. I do not know his other name.', 4600);
      world.scene.time.delayedCall(1500, () => this.leave(listing));
    }, { cancel: 'Bring it later', onCancel: () => this.leave(listing), from: { at: this.man!.sprite, speaker: BITTU } });
  }

  // --- Going ---

  private leave(listing: Listing): void {
    const { world } = this;
    const { home, id } = listing;
    pass(world, state => this.over(state, listing), () => {
      this.clear();
      const { door } = doorOf(home, id);
      world.teleport(door.x, door.y + 4);
    });
  }

  private clear(): void {
    this.clutter?.clear();
    this.man?.destroy();
    this.seller?.destroy();
    this.clutter = this.man = this.seller = this.paused = null;
    if (this.table) this.shut();
  }

  /** The table goes with whoever was sitting at it. */
  private shut(): void {
    this.table = null;
    this.lay(undefined);
    this.world.occupy(false);
  }

  destroy(): void {
    if (this.table) this.world.hud({ type: 'bargain', view: null });
  }
}
