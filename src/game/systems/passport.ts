import { AT, BACK, EXIT, place } from '../art/passport/plan.ts';
import { papersOf } from '../life/papers.ts';
import { stageAt } from '../places.ts';
import { formatClock } from '../simulation.ts';
import { Hall } from './passport/hall.ts';
import { Home } from './passport/home.ts';
import { inRoom, Mail } from './passport/mail.ts';
import { order } from './passport/orders.ts';
import { LOUNGE_HOURS, loungeOpen, Worldwide } from './passport/worldwide.ts';
import { Yard } from './passport/yard.ts';
import type { Point, System, World } from './world.ts';

const FADE = 150;
type Room = 'hall' | 'worldwide';

/** The Permit House and everything it sends after him: a constable, a postman, and in the end five desks on a carpet. */
export function createPassport(world: World): System {
  let yard: Yard;
  let home: Home;
  let mail: Mail;
  let room: Hall | Worldwide | null = null;
  let moving = false;
  /** How things stood when he went in, for whoever asks him when he comes out. */
  let before = '';

  /** Something happens in the dark between two rooms. */
  const through = (change: () => void): void => {
    if (moving) return;
    moving = true;
    const { cameras, time } = world.scene;
    cameras.main.fadeOut(FADE, 12, 10, 8);
    time.delayedCall(FADE + 20, () => {
      change();
      cameras.main.fadeIn(FADE, 12, 10, 8);
      moving = false;
    });
  };

  const outcome = (): string => {
    const { stage, failed } = papersOf(world.state);
    return `${stage}:${failed}`;
  };

  const open = (which: Room): void => {
    before = outcome();
    room = which === 'hall' ? new Hall(world, () => leave(BACK)) : new Worldwide(world, () => leave({ x: AT.worldwide.x, y: AT.worldwide.y + 12 }));
  };

  const close = (): void => {
    room?.destroy();
    room = null;
  };

  const enter = (which: Room): void => {
    world.dismount();
    world.audio.play('doorOpen');
    through(() => {
      const { x, y } = place({ x: EXIT.x, y: EXIT.y + 14 });
      world.apply(state => inRoom(state, which));
      world.teleport(x, y);
      open(which);
    });
  };

  const leave = ({ x, y }: Point): void => {
    world.audio.play('doorClose');
    through(() => {
      if (!room) return;
      const wasHall = room instanceof Hall;
      close();
      world.teleport(x, y);
      mail.remind();
      if (wasHall && outcome() !== before) yard.gate.farewell();
    });
  };

  /** Fainting carries him off without using the door, and a saved game puts him back without using it. */
  const follow = (): void => {
    const here = stageAt(world.player.x, world.player.y) === 'passport';
    if (here && !room) open(papersOf(world.state).room);
    else if (!here && room) close();
  };

  const lounge = (): void => {
    const { day, minuteOfDay } = world.state;
    if (!loungeOpen(day, minuteOfDay)) return world.speak(`Closed, says a sign in five languages. ${formatClock(LOUNGE_HOURS.from)} to ${formatClock(LOUNGE_HOURS.to)}, not on Sundays. It wishes me a pleasant evening in four of them.`, 4200);
    enter('worldwide');
  };

  return {
    create() {
      yard = new Yard(world, () => enter('hall'), lounge);
      home = new Home(world);
      mail = new Mail(world);
    },
    update(dt) {
      if (!moving) follow();
      yard.update(dt);
      home.update(dt);
      mail.update(dt);
      room?.update(dt);
    },
    time(before) {
      // Whoever stood at the gate yesterday goes first, and then the morning may bring somebody new.
      home.time(before);
      mail.time(before);
      if (before.day !== world.state.day) home.time();
      yard.time();
    },
    light(day) {
      yard?.light(day);
    },
    command(action, arg) {
      if (!order(world, action, arg)) return false;
      mail.remind();
      return true;
    },
    destroy() {
      close();
      for (const part of [yard, home, mail]) part.destroy();
    },
  };
}
