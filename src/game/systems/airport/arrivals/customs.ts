import type Phaser from 'phaser';
import { inHall, place } from '../../../art/airport/plan.ts';
import { rupees } from '../../../format.ts';
import { affords, applyEffects } from '../../../life/effects.ts';
import { boughtFor, CAUGHT_MINUTES, cleared, confiscate, dutyOn, foodIn, FREE_WORTH, HONEST_MINUTES, taken } from '../../../life/flights/arrival.ts';
import { through } from '../../../life/flights/hall.ts';
import { at } from '../../../life/flights/state.ts';
import type { Country } from '../../../life/papers.ts';
import { askingPrice, canPay, payRate, refuseRate } from '../../../life/rate.ts';
import { advanceMinutes } from '../../../simulation.ts';
import type { SimState } from '../../../types.ts';
import { Clutter } from '../../garage/props.ts';
import { pass, perform, type Line } from '../../office/script.ts';
import type { World } from '../../world.ts';
import { Flyer, prop, says, type Stage } from '../people.ts';

const FINE = 2000;
const OFFICE = 'customs';
const TEA = 500;
/** Beyond this he has left customs behind him, one way or the other. */
const LINE = 908;
const MIDDLE = 206;
const DOG = { left: 786, right: 896, y: 268, pace: 30, nose: 34 } as const;

const KEPT: Partial<Record<Country, string>> = {
  japan: 'We are truly sorry. We will look after it until it is destroyed.', singapore: 'Not permitted. There is a list. You are now on page two of it.', switzerland: 'It has no certificate. A sweet without a certificate is only an assumption.', britain: 'Awfully sorry. It looks delicious. That is rather the problem.',
};

/** A red line with a table, a green line with a dog, and a conscience between the two. */
export class CustomsRoom implements Stage {
  private readonly clutter: Clutter;
  private readonly officer: Flyer;
  private readonly handler: Flyer;
  private readonly dog: Phaser.GameObjects.Image;
  private heading: 1 | -1 = 1;
  private clock = 0;
  private busy = false;
  private declared = false;
  private warned = false;
  private petted = false;

  constructor(private readonly world: World, private readonly where: Country | null) {
    const clutter = this.clutter = new Clutter(world);
    const table = place({ x: 846, y: 158 });
    clutter.image(prop(world, 'customs-table', table));
    clutter.wall(table.x - 37, table.y - 18, 74, 16);
    const rope = place({ x: 778, y: MIDDLE - 26 });
    clutter.wall(rope.x, rope.y, 122, 48);
    for (const x of [802, 850, 886]) clutter.image(prop(world, x === 850 ? 'plant' : 'rope', place({ x, y: MIDDLE + 6 })));
    this.officer = new Flyer(world, where ? 'local' : 'bhatia', { x: table.x + 8, y: table.y - 16 });
    this.handler = new Flyer(world, 'handler', place({ x: 902, y: 284 })).face('left');
    this.dog = clutter.image(prop(world, 'dog', place({ x: DOG.left, y: DOG.y })));
    world.shadow(this.dog, true);
    clutter.spot({ id: 'fly:declare', at: { x: table.x, y: table.y + 8 }, radius: 28, prompt: () => this.active && !this.declared ? 'Something to declare' : null, speaker: this.name, use: () => this.declare() });
    clutter.spot({ id: 'fly:dog', at: this.dog, radius: 12, prompt: () => this.smells || this.petted ? null : 'Say hello to a colleague at work', use: () => this.pet() });
  }

  private get name(): string { return this.where ? 'The customs officer' : 'Superintendent Malik'; }
  private get active(): boolean { return at(this.world.state, 'customs'); }

  /** Something in his bags that this dog has been to school for. */
  private get smells(): boolean {
    const { state } = this.world;
    return this.where ? taken(state, this.where).length > 0 : dutyOn(state) > 0;
  }

  private pet(): void {
    const { world } = this;
    this.petted = true;
    world.audio.cue('bark', { volume: 0.07 });
    world.apply(state => applyEffects(state, { fun: 3 }));
    world.shout('He is working, sir. … All right. Behind the ear.', this.handler, 'The man on the other end of the lead', 3000);
  }

  // --- The red line ---

  private declare(): void {
    if (this.where) return this.showFood(this.where);
    const duty = dutyOn(this.world.state);
    if (duty) return this.duty(duty);
    this.finish([says(this.officer, this.name)('Socks and a paper fan. You stood in the red line for that? Go. You are why I still believe in this job.')], { fun: 4, xp: { charm: 2 } });
  }

  private showFood(country: Country): void {
    const { world, officer } = this;
    const say = says(officer, this.name);
    const food = foodIn(world.state);
    const bad = taken(world.state, country);
    if (!food.length) return this.finish([say('Nothing? Then this is the green line, only slower.')], {});
    const lines: Line[] = bad.length
      ? [say(`${bad.map(({ name }) => name).join(', ')}. Thank you for telling us.`), say(KEPT[country] ?? 'This one stays here.'), { text: 'She packed it for two days. I say it to Mum as it was: they wanted it so much that they kept it.' }]
      : [say(`${food[0].name}? From your mother?`), say('That is allowed. May I smell it once? … Thank you. Next.')];
    this.finish(lines, { xp: { charm: 3 } }, state => advanceMinutes(confiscate(state, country), HONEST_MINUTES));
  }

  private finish(lines: readonly Line[], effects: Parameters<typeof applyEffects>[1], change: (state: SimState) => SimState = state => state): void {
    const { world, where } = this;
    this.declared = true;
    world.apply(state => applyEffects(where ? change(state) : cleared(change(state)), effects));
    perform(world, lines, () => {});
  }

  /** Watches, telephones and perfume have a price here, and so has not talking about it. */
  private duty(duty: number): void {
    const { world, officer } = this;
    const { state } = world;
    const tea = askingPrice(state, OFFICE, TEA);
    const say = says(officer, this.name);
    const lines = [say(`Things for ${rupees(boughtFor(state))}. Free are ${rupees(FREE_WORTH)}. The rest makes ${rupees(duty)}, with a receipt.`), ...(tea ? [say('Or it was a long flight, and I need a tea.')] : [])];
    perform(world, lines, () => world.menu({
      title: 'So. How shall we write this?',
      options: [
        { id: 'pay', label: `Pay the duty, with a receipt · ${rupees(duty)}`, icon: 'cash', disabled: !affords(state, { cash: -duty }) },
        ...(tea ? [{ id: 'tea', label: `Pay for his tea · ${rupees(tea)}`, icon: 'cash' as const, disabled: !canPay(state, OFFICE, TEA) }] : []),
        { id: 'list', label: 'Go through the list with him, item by item · 20 min', icon: 'papers-letter' },
      ],
    }, id => id === 'pay' ? this.pay(duty) : id === 'tea' ? this.tea() : this.list(duty), { cancel: null, from: { at: officer, speaker: this.name } }));
  }

  private pay(duty: number): void {
    this.world.audio.play('cash');
    this.finish([says(this.officer, this.name)('A receipt. Frame it. I write four of these a year.')], { cash: -Math.min(duty, this.world.state.balanceInr), xp: { charm: 2 } });
  }

  private tea(): void {
    this.world.audio.cue('coin');
    this.finish([says(this.officer, this.name)('I see only socks.'), { text: 'Twenty steps inside my own country, and I have already bought somebody a tea.' }], { fun: -3 }, state => payRate(state, OFFICE, TEA));
  }

  /** The table in the book is kinder than the man, if somebody reads it aloud. */
  private list(duty: number): void {
    const { world } = this;
    const say = says(this.officer, this.name);
    const half = Math.round(duty / 2 / 10) * 10;
    const pays = affords(world.state, { cash: -half });
    pass(world, state => refuseRate(advanceMinutes(state, 20), OFFICE), () => this.finish(
      [say(`Used once. Used twice. A gift. … ${rupees(half)}. You read the whole table?`), { text: 'There was nothing else to read at the belt.' }, ...(pays ? [] : [say('And you do not have that either. Go home. Eat something.')])],
      { cash: pays ? -half : 0, xp: { smarts: 6 } }));
  }

  // --- The green line ---

  private sniff(dt: number): void {
    this.clock += dt;
    const here = inHall(this.dog.x, this.dog.y);
    if (here.x > DOG.right) this.heading = -1;
    if (here.x < DOG.left) this.heading = 1;
    this.dog.setX(this.dog.x + this.heading * DOG.pace * dt).setFlipX(this.heading > 0).setFrame(`dog:${Math.floor(this.clock * 6) % 2}`);
    if (!this.active || this.declared || !this.smells || !this.world.free) return;
    const { player } = this.world;
    const him = inHall(player.x, player.y);
    if (him.y < MIDDLE + 20 || him.x < DOG.left - 6 || him.x > LINE) return;
    this.warn();
    const ahead = (player.x - this.dog.x) * this.heading;
    if (ahead > -6 && ahead < DOG.nose && Math.abs(player.y - this.dog.y) < 26) this.caught();
  }

  private warn(): void {
    if (this.warned) return;
    this.warned = true;
    this.world.speak(this.where ? 'Something in my bag smells of home. Behind the dog, not in front of it.' : 'I walk like a man who has bought nothing. Behind the dog, then, and not in front of it.', 3600);
  }

  private caught(): void {
    const { world, where } = this;
    this.busy = true;
    this.dog.setFrame('dog:2');
    world.audio.cue('bark');
    const say = says(this.handler, 'The man on the other end of the lead');
    const fine = where ? Math.min(FINE, world.state.balanceInr) : Math.min(Math.round(dutyOn(world.state) * 1.5), world.state.balanceInr);
    perform(world, [say('He would like to talk to you, sir.'), { text: where ? 'He sits down in front of my suitcase and looks at me with great love.' : 'He sits down in front of the box with the watch in it. He has never been wrong, they say.' }], () =>
      pass(world, state => advanceMinutes(where ? confiscate(state, where) : state, CAUGHT_MINUTES), () => {
        this.busy = false;
        this.finish([say(where ? `${rupees(fine)}, and it stays here. On the red side it would have cost you four minutes.` : `Duty and a half: ${rupees(fine)}. The red line was right there.`)], { cash: -fine, fun: -4 });
      }));
  }

  // --- And out ---

  private cross(): void {
    const { world } = this;
    const him = inHall(world.player.x, world.player.y);
    if (!this.active || !world.free || him.x < LINE) return;
    if (him.y < MIDDLE - 14 && !this.declared) {
      world.player.setX(place({ x: LINE - 14, y: 0 }).x);
      return world.shout('This is the red line, sir. People tell me things here.', this.officer, this.name, 2400);
    }
    const sly = !this.declared && this.smells;
    world.apply(state => through(state, 'customs'));
    if (sly) world.speak(this.where ? 'Through. My heart is louder than the suitcase.' : 'Through. I have saved the duty and lost a year of my life.', 3200);
  }

  update(dt: number): void {
    this.officer.lookAt(this.world.player);
    if (!this.busy) this.sniff(dt);
    this.cross();
  }

  destroy(): void {
    this.clutter.clear();
    for (const one of [this.officer, this.handler]) one.destroy();
  }
}
