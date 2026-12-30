import type Phaser from 'phaser';
import { headingsOf } from '../../art/garage/sheets.ts';
import { buildingOf, companyFor, COMPANIES } from '../../companies.ts';
import { rupees } from '../../format.ts';
import { inCar } from '../../life/garage.ts';
import { calledIn, loseJob, payoff, survive } from '../../life/office/cuts.ts';
import { NANDINI, nameOf } from '../../life/office/people.ts';
import { patchOffice, type Spell } from '../../life/office/state.ts';
import { present } from '../../life/office/day.ts';
import type { World } from '../world.ts';
import { OUTSIDE } from './plan.ts';
import { pass, perform, type Line } from './script.ts';
import { Staff } from './staff.ts';

/** What fits in one box next to the plant. */
const KEEPSAKES = {
  mug: { label: 'The mug that says “World’s okayest employee”', home: 'The mug holds toothbrushes now. It has never been so useful.' },
  stapler: { label: 'The stapler. It was never yours', home: 'The stapler goes in the drawer. It will be a very stapled household.' },
  photo: { label: 'The photo from the day the lift stopped', home: 'The photo goes on the wall. Five people, one lift, forty minutes. All laughing.' },
} as const;
type Keepsake = keyof typeof KEEPSAKES;

const OPENING: Record<'cut' | 'plan', readonly string[]> = {
  cut: ['Do you have a minute? Bring the chair. Not that one, that one is leaving too.', 'I have practised this in the mirror. In the mirror you were taller.', 'They are closing eleven chairs. One of them is yours. It is not about your work. I have read your work. I liked it.'],
  plan: ['Do you have a minute? You know the room.', 'The plan did not work out. I am sorry. I wrote it, I know how it reads.', 'So this is the last meeting. There are biscuits. Take two.'],
};
const REPLIES = {
  thanks: { label: 'Thank you for saying it properly', says: 'You are the first today who said thank you. Now I need the tissues.' },
  why: { label: 'Why me?', says: 'A spreadsheet. It does not know you bring tea to the guard. I told it. It has no cell for that.' },
  chair: { label: 'Can I keep the chair?', says: 'No. But I will be looking out of the window between five and ten past.' },
} as const;

/** Where the box is, seen from his feet. */
interface Held { x: number; y: number; behind: boolean }

/** By the way he faces: down, up, left, right. */
const inArms = (way: number): Held => [
  { x: 0, y: -3, behind: false }, { x: 0, y: -5, behind: true }, { x: -7, y: -4, behind: false }, { x: 7, y: -4, behind: false },
][way] ?? { x: 0, y: -3, behind: false };

/** The minute somebody asks for a minute. And the box. */
export class Goodbye {
  private readonly world: World;
  private box: Phaser.GameObjects.Image | null = null;
  private busy = false;
  private walker: Staff | null = null;

  constructor(world: World) {
    this.world = world;
  }

  /** Thursday, half past something. Returns true when a scene has begun. */
  today(): boolean {
    if (this.busy) return true;
    const { state } = this.world;
    const why = state.zone === 'office' ? calledIn(state) : null;
    if (why === 'spared') this.spared();
    return why === 'plan' || why === 'out' ? this.begin(why === 'plan' ? 'plan' : 'cut') : false;
  }

  private spared(): void {
    const { state: next, gone } = survive(this.world.state);
    this.world.apply(() => next);
    this.world.hud({ type: 'card', card: {
      kicker: 'The small meeting room', title: 'Not you. Not today', tone: 'info', icon: 'job',
      lines: [gone ? `${nameOf(gone)} walks past with a cardboard box and a plant, says “it is fine” and holds the door open with one foot.` : 'People from the floor below carry boxes to the bus stop. The guard salutes every one of them.', 'The biscuits are back by four. Nobody takes one.'],
    } });
  }

  private begin(why: 'cut' | 'plan'): boolean {
    this.busy = true;
    const { player } = this.world;
    this.world.occupy(true);
    const nandini = new Staff(this.world, { id: 'nandini', ...NANDINI }, { x: player.x + 74, y: player.y + 10 });
    const by = { at: nandini.at, name: NANDINI.name };
    nandini.face('left').go([{ x: player.x + 20, y: player.y + 2 }], () => {
      perform(this.world, OPENING[why].map((text) => ({ text, by })), () => this.reply(why, nandini, by));
    });
    this.walker = nandini;
    return true;
  }

  private reply(why: 'cut' | 'plan', nandini: Staff, by: Line['by']): void {
    const from = { at: nandini.at, speaker: NANDINI.name };
    this.world.menu({ title: 'Ask me anything. I have answers to four of them.', options: Object.entries(REPLIES).map(([id, { label }]) => ({ id, label })) }, (id) => {
      const { severance, leave, pension, total, days } = payoff(this.world.state, why);
      const lines: Line[] = [
        { text: REPLIES[id as keyof typeof REPLIES].says, by },
        { text: `It is all in the envelope. ${rupees(severance)} for ${days} days, ${rupees(leave)} for leave you never took, ${rupees(pension)} from the pension savings. ${rupees(total)}.`, by },
        { text: 'And I rang your landlady about the rent. She says a week. She also says to eat.', by },
      ];
      perform(this.world, lines, () => this.pack(why, nandini));
    }, { cancel: null, from });
  }

  /** Handing in the badge himself: no envelope, the same box. */
  quit(): void {
    if (this.busy) return;
    this.busy = true;
    this.pack('quit', null);
  }

  private pack(why: Spell['why'], nandini: Staff | null): void {
    this.world.menu({ title: 'One box, standard size. The plant goes in anyway. What else?', options: (Object.keys(KEEPSAKES) as Keepsake[]).map((id) => ({ id, label: KEEPSAKES[id].label })) }, (id) => {
      const [friend] = present(this.world.state);
      const words = why === 'quit' ? 'You are really going? Then take my good pen. No. The other one.' : 'This is stupid. I will say so in the group. In capitals.';
      const lines: Line[] = friend ? [{ text: words, by: { at: this.world.player, name: nameOf(friend) } }] : [];
      perform(this.world, lines, () => this.walkOut(why, id as Keepsake, nandini));
    }, { cancel: null });
  }

  private walkOut(why: Spell['why'], keepsake: Keepsake, nandini: Staff | null): void {
    const company = companyFor(this.world.state).id;
    const out = OUTSIDE[company === 'idle' ? 'base' : buildingOf(company)];
    pass(this.world, (state) => patchOffice(loseJob(state, why), { box: ['plant', keepsake], room: null }), () => {
      nandini?.destroy();
      this.walker = null;
      this.busy = false;
      this.world.teleport(out.x, out.y);
      this.world.audio.cue('quest');
      const { next } = this.world.state.career;
      this.world.toast('Between jobs', {
        text: next ? `${COMPANIES[next.company].name} expects you on day ${next.startDay}. Until then, nobody does.` : 'The rung you reached is yours to keep. Openings are in the Work app.', tone: 'info', icon: 'job',
      });
      this.world.speak('One box. It is lighter than it looks. That is almost worse.', 4200);
    });
  }

  // --- The box ---

  update(dt: number): void {
    this.walker?.update(dt);
    const { box } = this.world.state.life.office;
    if (!box) return this.drop();
    if (this.world.state.zone === 'room' && this.world.free) return this.unpack(box);
    if (box.length) this.carry();
  }

  private carry(): void {
    const { player, scene, state } = this.world;
    this.box ??= scene.add.image(0, 0, 'office-box', 0).setOrigin(0.5, 1);
    const onTheBack = state.riding || state.pushing;
    const { x, y, behind } = onTheBack ? this.tail() : inArms(Math.floor(Number(player.frame.name) / 3));
    // Wider than one step, because he may still move in this frame.
    this.box.setPosition(player.x + x, player.y + y).setDepth(player.y + (behind ? -4 : 4)).setVisible(player.visible && !(state.riding && inCar(state))).setScale(onTheBack ? 0.7 : 1);
  }

  /** Strapped to the back of whatever he rides. The picture knows which way that points. */
  private tail(): Held {
    const { player, state } = this.world;
    const ways = headingsOf(state);
    const turned = (Number(player.frame.name) % ways) / ways * Math.PI * 2;
    return { x: -Math.cos(turned) * 10, y: -10 - Math.sin(turned) * 5, behind: Math.sin(turned) > 0.3 };
  }

  private unpack(box: readonly string[]): void {
    const keepsake = box.find((one): one is Keepsake => Object.hasOwn(KEEPSAKES, one));
    this.world.apply((state) => patchOffice(state, { box: null }));
    this.drop();
    if (keepsake) this.world.speak(`The plant gets the window. It is plastic, it will not mind. ${KEEPSAKES[keepsake].home}`, 6200);
  }

  private drop(): void {
    this.box?.destroy();
    this.box = null;
  }
}
