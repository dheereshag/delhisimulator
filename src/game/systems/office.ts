import { officeLife } from '../art/officeLife.ts';
import { officePride } from '../art/officePride.ts';
import { active, offers } from '../career.ts';
import { COMPANIES, companies, companyFor, employed, isTenant, type BuildingId } from '../companies.ts';
import { campuses } from '../district.ts';
import { rupees } from '../format.ts';
import { available, completeTask, JOBS, type Task } from '../jobs.ts';
import { birthdayOn, now, present } from '../life/office/day.ts';
import { happened, patchOffice } from '../life/office/state.ts';
import { stageAt } from '../places.ts';
import { formatClock, isSunday, isWorkTime } from '../simulation.ts';
import { registerSprite } from '../textures.ts';
import { BossTalk } from './office/boss.ts';
import { Colleagues } from './office/chat.ts';
import { DeskWork } from './office/desk.ts';
import { Floors } from './office/floor.ts';
import { Goodbye } from './office/goodbye.ts';
import { Interview } from './office/interview.ts';
import { Mail } from './office/mail.ts';
import { Meeting } from './office/meeting.ts';
import { Papers } from './office/papers.ts';
import { hitPrinter } from './office/printer.ts';
import { ChairRace } from './office/race.ts';
import { Room, type RoomTalk } from './office/room.ts';
import type { Point, System, World } from './world.ts';

const BASE_PEOPLE = ['priya', 'rohit', 'neha', 'imran', 'kavya'];
/** Minutes before the end of a Saturday when somebody turns a chair around. */
const RACE_BEFORE = 90;
/** Minutes before work in which the door already opens. */
const OPENS_BEFORE = 60;

/** Where he works, who he works with, and how he comes and goes. */
class Office implements System {
  private readonly world: World;
  private rooms: Room[] = [];
  private floors!: Floors;
  private desk!: DeskWork;
  private boss!: BossTalk;
  private people!: Colleagues;
  private meeting!: Meeting;
  private race!: ChairRace;
  private interview!: Interview;
  private goodbye!: Goodbye;
  private mail!: Mail;
  private papers!: Papers;
  /** Seconds until somebody notices him in the door. Null when he has been noticed. */
  private noticed: number | null = null;
  private lost = false;

  constructor(world: World) {
    this.world = world;
  }

  create(): void {
    const { world } = this;
    for (const [key, sprite] of Object.entries({ ...officeLife, 'office-pride': officePride })) registerSprite(world.scene, key, sprite);
    this.goodbye = new Goodbye(world);
    this.boss = new BossTalk(world, () => this.bossAt(), () => this.goodbye.quit());
    this.people = new Colleagues(world, () => this.room, this.boss);
    this.desk = new DeskWork(world);
    this.meeting = new Meeting(world, this.boss, (id) => this.people.at(id));
    this.race = new ChairRace(world, (id) => this.people.at(id));
    this.interview = new Interview(world);
    this.mail = new Mail(world, this.boss);
    this.papers = new Papers(world);
    const talk = this.talk();
    this.rooms = [new Room(world, 'base', talk), ...campuses.map(({ id }) => new Room(world, id, talk))];
    this.floors = new Floors(world, talk);
    // A talk that was cut off by a reload starts again from the door.
    this.lost = world.state.life.office.room === 'interview';
  }

  private talk(): RoomTalk {
    return {
      boss: () => this.boss.talk(),
      colleague: (id) => this.colleague(id),
      printer: () => { if (this.room) hitPrinter(this.world, this.room.printer); },
      table: () => this.table(),
      desk: () => this.desk.open(),
      coffee: () => this.people.coffee(),
    };
  }

  /** The room that belongs to the company he works for, when it exists. */
  private get room(): Room | null {
    const { id } = companyFor(this.world.state);
    return isTenant(id) ? this.floors.room : this.rooms.find(({ company }) => company === id) ?? null;
  }

  private bossAt(): Point {
    const own = this.room?.boss;
    if (own) return own.at;
    const walker = this.world.scene.children.list.find((one) => (one as Phaser.GameObjects.Sprite).texture?.key === 'person-boss');
    return walker as Phaser.GameObjects.Sprite ?? this.world.player;
  }

  update(dt: number): void {
    if (this.lost) {
      this.lost = false;
      if (stageAt(this.world.player.x, this.world.player.y) === 'hall') this.interview.resume();
      else this.world.apply((state) => patchOffice(state, { room: null }));
    }
    for (const room of this.rooms) room.update(dt);
    this.floors.update(dt);
    this.meeting.update(dt);
    this.race.update(dt);
    this.interview.update(dt);
    this.goodbye.update(dt);
    if (!this.world.free) return;
    if (this.noticed !== null) this.comeIn(dt);
    else if (!this.goodbye.today()) this.mail.update();
  }

  /** After the lift has opened its doors, and after his own thoughts. */
  private comeIn(dt: number): void {
    this.noticed! -= dt;
    if (this.noticed! > 0 || this.world.state.speech) return;
    this.noticed = null;
    this.mail.arrive();
    this.mail.remind();
  }

  time(before: Parameters<NonNullable<System['time']>>[0]): void {
    for (const room of this.rooms) room.refresh();
    this.floors.room?.refresh();
    this.mail.time(before);
  }

  light(): void {
    this.mail?.remind();
  }

  destroy(): void {
    for (const room of this.rooms) room.destroy();
    this.floors.destroy();
    this.interview.clear();
  }

  // --- Things he uses ---

  /** Something E works on that belongs to work. False when it is somebody else's business. */
  private use(id = ''): boolean {
    const { state } = this.world;
    if (id === 'laptop' || id === 'library') this.world.hud({ type: 'desk', mode: 'study' });
    else if (id === 'phone') this.phone();
    else if (id === 'interview') this.careerCentre();
    else if (id === 'office_door') this.sign('base');
    else if (Object.hasOwn(companies, id)) this.sign(id as BuildingId);
    else if (state.zone !== 'office') return false;
    else if (id === 'desk') this.desk.open();
    else if (id === 'meeting') this.table();
    else if (id === 'boss') this.boss.talk();
    else if (id === 'coffee') this.people.coffee();
    else if (BASE_PEOPLE.includes(id)) this.colleague(id);
    else return false;
    return true;
  }

  private phone(): void {
    this.world.hud({ type: 'phone', app: 'work' });
  }

  private sign(id: BuildingId): void {
    const { name, startMinute, endMinute } = companies[id];
    const mine = companyFor(this.world.state);
    if (mine.id === id) return this.world.speak(this.shut(name, startMinute, endMinute), 3400);
    this.world.speak(mine.id === 'idle' ? 'The door reads my badge, thinks, and says no. It says it kindly.' : `Wrong badge. I work at ${mine.name}.`, 3400);
  }

  /** Why his own door stays shut, and until when. */
  private shut(name: string, start: number, end: number): string {
    const { state } = this.world;
    const opens = formatClock(start - OPENS_BEFORE);
    if (isSunday(state.day)) return `Sunday. ${name} opens on Monday at ${opens}. The guard asks if everything is all right at home.`;
    if (state.minuteOfDay < start - OPENS_BEFORE) return `Too early. ${name} opens at ${opens} and work starts at ${formatClock(start)}. There is tea across the road.`;
    return `${name} · Monday to Saturday · ${formatClock(start)} to ${formatClock(end)}`;
  }

  private careerCentre(): void {
    if (this.interview.open()) return;
    const [next] = active(this.world.state).filter(({ result }) => result === 'invite');
    const waiting = offers(this.world.state).length;
    this.world.menu({
      title: next ? `Interview with ${COMPANIES[next.company].name}: day ${next.day}, ${formatClock(next.minute)}. You may come a quarter of an hour early.`
        : waiting ? 'There is a contract on your phone. It will not sign itself.' : 'Nobody is waiting for you yet. The board has this week’s openings.',
      options: [{ id: 'app', label: 'See the openings' }],
    }, () => this.phone());
  }

  private colleague(id: string): void {
    const { state } = this.world;
    if (now(state) === 'lunch') return this.people.lunch();
    const saturday = state.day % 7 === 6 && !happened(state, 'race') && state.minuteOfDay >= companyFor(state).endMinute - RACE_BEFORE && isWorkTime(state);
    if (!saturday) return this.people.talk(id);
    this.world.menu({ title: 'It is Saturday. The boss is on the phone. Two chairs, one corridor.', options: [{ id: 'race', label: 'Race · 5 min · +Fun' }, { id: 'talk', label: 'Only talk' }] }, (choice) => {
      if (choice === 'race' && this.room) this.race.start(this.room.plan, id);
      else this.people.talk(id);
    });
  }

  /** Whatever is on at the long table: a meeting, a cake, a client. */
  private table(): void {
    const { state } = this.world;
    const birthday = birthdayOn(state);
    if (now(state) === 'meeting') return this.meet();
    if (now(state) === 'lunch') return this.people.lunch();
    if (birthday && !happened(state, 'cake') && isWorkTime(state)) return this.people.cake(birthday);
    this.client();
  }

  private meet(): void {
    if (this.room && present(this.world.state).length) this.meeting.start(this.room.plan.table);
  }

  private client(): void {
    const { state } = this.world;
    const tasks: Task[] = ['pitch', 'notes'];
    this.world.menu({
      title: state.meetingDay === state.day ? 'The client has gone. He took the good biscuits.' : `A client is here until ${formatClock(companyFor(state).endMinute)}.`,
      options: tasks.map((id) => ({ id, label: `${JOBS[id].label} · ${JOBS[id].minutes} min · +${rupees(JOBS[id].pay)}`, disabled: !available(state, id) })),
    }, (id) => {
      this.world.apply((before) => completeTask(before, id as Task));
      this.world.speak(id === 'pitch' ? 'Slide nine was upside down. They liked slide nine best.' : 'Four pages. Three of them are what the client had for lunch.', 3400);
    });
  }

  // --- Commands ---

  private readonly commands: Record<string, (arg?: string) => void> = {
    phone: () => this.phone(),
    arrive: () => { this.noticed = 0.6; },
    up: () => this.desk.up(),
    sit: () => this.desk.sit(),
    ticket: (arg) => this.desk.ticket(arg),
    overtime: (arg) => this.desk.overtime(arg),
    skip: () => this.desk.skip(),
    wait: () => this.desk.wait(),
    standup: (arg) => this.desk.standup(arg),
    pass: (arg) => this.desk.pass(arg),
    slump: (arg) => this.desk.slump(arg),
    case: (arg) => this.desk.visitor(arg),
    crisis: (arg) => this.desk.crisis(arg),
    lesson: (arg) => this.desk.lesson(arg),
    lunch: () => { this.desk.up(); this.people.lunch(); },
    meeting: () => { this.desk.up(); this.meet(); },
    apply: (arg) => this.papers.apply(arg),
    followup: (arg) => this.papers.followUp(arg),
    sign: (arg) => this.papers.sign(arg),
    stay: (arg) => this.papers.stay(arg),
    leave: (arg) => this.papers.leave(arg),
    counter: (arg) => this.papers.counter(arg),
    cancel: (arg) => this.papers.cancel(arg),
    call: (arg) => this.papers.call(arg),
    lift: () => this.papers.lift(),
  };

  command(action: string, arg?: string): boolean {
    if (action === 'office:use') return this.use(arg);
    const name = action.startsWith('office:') ? action.slice(7) : '';
    if (!Object.hasOwn(this.commands, name)) return false;
    this.commands[name](arg);
    if (employed(this.world.state)) this.mail.remind();
    return true;
  }
}

export const createOffice = (world: World): System => new Office(world);
