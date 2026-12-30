import type Phaser from 'phaser';
import { GATE, place } from '../../art/airport/plan.ts';
import { formatClock } from '../../simulation.ts';
import { DELAY_NEWS, DELAY_PARTS, delayOf, FIRST_GATE, gateChanged, gateShuts, GATE_NEWS, leavesAt, newGate, sandwich, zoneOf, ZONES } from '../../life/flights/hall.ts';
import { flightsOf, once, paidFor, patchFlights } from '../../life/flights/state.ts';
import { Clutter } from '../garage/props.ts';
import { perform } from '../office/script.ts';
import type { World } from '../world.ts';
import { Flyer, prop, says, traveller, type Stage } from './people.ts';

const DSOUZA = 'Miss D’Souza, gate';
const SPEAKER = 'The loudspeaker';
/** Minutes before the gate shuts at which she picks up the telephone and pretends. */
const BOARDS = 40;
const ZONE_EVERY = 9;
/** Minutes for each zone while he is not there to watch. */
const LATE_ZONE = 7;
/** The strip in front of the door where everybody already stands. */
const PEN = { from: 1572, to: 1640 } as const;

const EXCUSES = [
  'the plane is late because the other plane is late', 'the crew is on its way and has been on its way since four', 'a small lamp is on that should be off. We are talking to the lamp',
] as const;

/** Miss D’Souza, a door, and a crowd in which every zone is zone one. */
export class GateRoom implements Stage {
  private readonly clutter: Clutter;
  private readonly lady: Flyer;
  private readonly crowd: Flyer[] = [];
  private boarding = false;
  private zone = 0;
  private clock = 0;
  /** Her eyes: on the screen while positive, on the queue while negative. */
  private reading = 2;
  private caught = 0;
  private paper: Phaser.GameObjects.Image | null = null;

  constructor(private readonly world: World, private readonly groan: () => void, private readonly dash: () => void, private readonly board: (early: boolean) => void) {
    const clutter = this.clutter = new Clutter(world);
    const at = place({ x: GATE.desk, y: GATE.y });
    clutter.image(prop(world, 'gate-desk', at));
    clutter.wall(at.x - 20, at.y - 14, 40, 14);
    this.lady = new Flyer(world, 'dsouza', { x: at.x - 6, y: at.y - 14 });
    clutter.spot({ id: 'fly:gate', at: { x: at.x, y: at.y + 14 }, radius: 26, prompt: () => this.atGate ? this.moved ? 'A piece of paper on the desk' : 'Ask Miss D’Souza' : null, speaker: DSOUZA, use: () => this.moved ? this.read() : this.ask() });
    clutter.spot({ id: 'fly:aboard', at: place({ x: GATE.door, y: 122 }), radius: 20, prompt: () => this.boarding ? 'Onto the plane' : null, use: () => this.tryDoor() });
  }

  private get atGate(): boolean {
    return flightsOf(this.world.state).step === 'gate';
  }

  /** The plane is somewhere else now, and so is she. */
  private get moved(): boolean {
    const { state } = this.world;
    return this.atGate && gateChanged(state) && !flightsOf(state).gateKnown;
  }

  // --- The other gate ---

  private read(): void {
    const { world } = this;
    const gate = newGate(world.state)!;
    const left = gateShuts(world.state) - world.state.minuteOfDay;
    world.audio.cue('error', { volume: 0.06 });
    world.menu({
      title: `“Garuda Lite: now gate ${gate}.” Written by hand, with a small sad face. It is on the other side of the building, and there are ${left} minutes left.`,
      options: [{ id: 'run', label: `Run to gate ${gate}`, icon: 'fly-gate' }, { id: 'sit', label: 'First a moment of silence for gate 9', icon: 'next' }],
    }, id => id === 'run' ? this.dash() : world.speak('It was a good gate. It had a window.'), { cancel: null });
  }

  private news(): void {
    const { world } = this;
    const { state } = world;
    const gate = newGate(state);
    if (!gate || !gateChanged(state) || once(state, `gate:${gate}`)) return;
    world.apply(s => patchFlights(s, { once: [...flightsOf(s).once, `gate:${gate}`] }));
    if (paidFor(state, 'sms')) {
      world.audio.cue('message');
      world.toast(`Now gate ${gate}`, { text: 'Garuda Lite: “Surprise!” The forty-nine rupees have paid for themselves.', icon: 'fly-gate', tone: 'gold' });
    } else {
      world.audio.cue('metro-chime', { volume: 0.06 });
      world.shout(`…passengers of Garuda Lite four one… kindly note… gate ${gate < 30 ? 'twenty' : 'thirty'}… krrrk… not nine… thank you for…`, { x: world.player.x + 40, y: world.player.y - 60 }, SPEAKER, 5200);
    }
  }

  // --- Late ---

  /** It is said in pieces, because a whole hour at once would be bad for business. */
  private late(): void {
    const { world } = this;
    const { state } = world;
    const { told } = flightsOf(state);
    const delay = delayOf(state);
    if (!delay || told >= DELAY_PARTS || !this.atGate || state.minuteOfDay < DELAY_NEWS + told * 14) return;
    const part = Math.round(delay / DELAY_PARTS / 5) * 5 * (told + 1);
    world.apply(s => patchFlights(s, { told: told + 1 }));
    world.audio.cue('groan', { volume: 0.08 });
    this.groan();
    world.shout(`We regret: ${EXCUSES[told]}. New time ${formatClock(told === DELAY_PARTS - 1 ? leavesAt(state) : leavesAt(state) - delay + part)}.`, this.lady, DSOUZA, 5000);
    if (told === 1) this.lunch();
  }

  private lunch(): void {
    const { world } = this;
    world.scene.time.delayedCall(5200, () => {
      if (!this.lady.image.active) return;
      if (!world.free) return this.lunch();
      world.audio.cue('crunch');
      world.apply(sandwich);
      world.speak('They have given everybody a free sandwich. It is cold in the middle and warm at both ends. We are all strangely moved.', 5000);
    });
  }

  private ask(): void {
    const { world, lady } = this;
    const { state } = world;
    const left = gateShuts(state) - BOARDS - state.minuteOfDay;
    const zone = zoneOf(state);
    if (this.boarding) return world.shout(zone <= this.zone ? 'Zone one to me, please. You are allowed, sir. You may now walk normally.' : `Your zone is ${zone}. This is zone ${this.zone}. The others are also not zone ${this.zone}, I know.`, lady, DSOUZA, 3800);
    world.shout(left > 0 ? `Boarding in ${left} minutes. You may stand in a line now, it changes nothing.` : 'Any moment. That is a technical term.', lady, DSOUZA, 3600);
  }

  // --- Boarding ---

  private get opens(): number {
    const { state } = this.world;
    return Math.max(gateShuts(state) - BOARDS, newGate(state) ? GATE_NEWS + 1 : 0);
  }

  private open(): void {
    const { world } = this;
    this.boarding = true;
    // Whoever comes late finds them in the middle of it.
    this.zone = Math.max(1, Math.min(ZONES, 1 + Math.floor((world.state.minuteOfDay - this.opens) / LATE_ZONE)));
    this.clock = ZONE_EVERY;
    world.audio.cue('metro-chime', { volume: 0.07 });
    for (let i = 0; i < 13; i++) {
      const goal = place({ x: PEN.from + (i * 23) % 58, y: 168 + (i * 31) % 86 });
      this.crowd.push(new Flyer(world, traveller(i * 5 + world.state.day), place({ x: 1420 + (i * 17) % 90, y: 200 + (i * 29) % 70 })).go([goal]));
    }
    const zone = zoneOf(world.state);
    perform(world, [says(this.lady, DSOUZA)(this.zone > 1 ? `Zone ${this.zone}, please. The others are in already, and so are their elbows.` : 'We now invite zone one. Only zone one.'), { text: `Everybody stands up. My card says zone ${zone}. ${zone <= this.zone ? zone === 1 ? 'I paid to be first, and I am eleventh.' : 'So I am one of them.' : 'I could wait. Or I could move only while she reads.'}` }], () => {});
  }

  private proceed(dt: number): void {
    this.clock -= dt;
    if (this.clock <= 0 && this.zone < ZONES) {
      this.clock = ZONE_EVERY;
      this.zone++;
      this.world.shout(`Zone ${this.zone}, please. Zone ${this.zone} only, sir.`, this.lady, DSOUZA, 2400);
    }
    this.look(dt);
    if (Math.random() < dt * 0.35) this.nextAboard();
    this.show();
  }

  private nextAboard(): void {
    const one = this.crowd.find(each => !each.walking);
    one?.go([place({ x: GATE.door, y: 160 }), place({ x: GATE.door, y: 114 })], () => one.image.setVisible(false));
  }

  /** She reads, she looks up, and whoever is moving then has a zone. */
  private look(dt: number): void {
    const was = this.reading;
    this.reading -= dt;
    if (this.reading < -1.5) this.reading = 1.6 + Math.random() * 1.8;
    if (was > 0 !== this.reading > 0) this.lady.face(this.reading > 0 ? 'up' : 'right');
    if (was > 0 && this.reading <= 0) this.world.float('!', 'bad', { x: this.lady.x, y: this.lady.y - 4 });
    if (this.reading > -0.35 || !this.world.free || zoneOf(this.world.state) <= this.zone) return;
    const { player } = this.world;
    const { x } = place({ x: PEN.from, y: 0 });
    const { x: vx, y: vy } = player.body!.velocity;
    if (player.x > x && Math.hypot(vx, vy) > 12) this.catch();
  }

  private catch(): void {
    const { world } = this;
    const words = [`Zone ${zoneOf(world.state)}, sir. I can see your shoes.`, 'Sir. I have three brothers. I know this game.', 'Again? Now I am almost proud of you. Back.'];
    const back = place({ x: PEN.from - 34, y: 216 });
    this.reading = 2.6;
    world.audio.cue('error', { volume: 0.08 });
    world.shout(words[Math.min(this.caught++, 2)], this.lady, DSOUZA, 2600);
    world.occupy(true);
    world.scene.tweens.add({ targets: world.player, x: back.x, y: back.y, duration: 420, ease: 'Sine.easeOut', onComplete: () => world.occupy(false) });
  }

  private show(): void {
    const { world } = this;
    const zone = zoneOf(world.state);
    const allowed = zone <= this.zone;
    world.track('fly-zone', { title: `Zone ${this.zone} is boarding`, detail: allowed ? 'That includes you' : `You are zone ${zone}. She is ${this.reading > 0 ? 'reading' : 'looking'}`, tone: allowed ? 'good' : this.reading > 0 ? 'info' : 'bad', icon: 'fly-pass', order: 0, target: allowed ? place({ x: GATE.door, y: 122 }) : undefined });
  }

  private tryDoor(): void {
    const early = zoneOf(this.world.state) > this.zone;
    this.boarding = false;
    this.world.track('fly-zone', null);
    this.world.audio.beep(1.7);
    this.board(early);
  }

  update(dt: number): void {
    const { world } = this;
    this.lady.update(dt);
    for (const one of this.crowd) one.update(dt);
    this.sheet();
    if (!world.free) return;
    if (this.atGate || flightsOf(world.state).step === 'trays') this.news();
    this.late();
    if (this.boarding) return this.proceed(dt);
    const near = world.player.x > place({ x: 1420, y: 0 }).x;
    if (this.atGate && !this.moved && near && world.state.minuteOfDay >= this.opens) this.open();
  }

  /** Once the gate has moved she is gone, and the desk explains nothing. */
  private sheet(): void {
    const gone = this.moved;
    this.lady.image.setVisible(!gone);
    if (gone && !this.paper) this.paper = this.clutter.image(prop(this.world, 'note', place({ x: GATE.desk - 8, y: GATE.y - 11 }), place({ x: 0, y: GATE.y }).y + 1));
    this.paper?.setVisible(gone);
  }

  destroy(): void {
    this.world.track('fly-zone', null);
    this.clutter.clear();
    for (const one of [this.lady, ...this.crowd]) one.destroy();
  }
}

export const gateNow = (world: World): number => flightsOf(world.state).gateKnown ? newGate(world.state) ?? FIRST_GATE : FIRST_GATE;
