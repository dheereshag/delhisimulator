import type { Cue } from '../../audio.ts';
import { speedOf, type Knock } from './ball.ts';
import { clamp, GROUND } from './field.ts';
import { APPEALS, COLLIDED, DROPPED, oneOf } from './lines.ts';
import type { Rally, RallyEvent } from './rally.ts';
import type { Show } from './show.ts';

type KnockId = Knock['kind'];

const loud = (speed: number, most = 0.3): number => clamp(speed / 26, 0.08, 1) * most;

/** What each thing the ball runs into sounds and looks like. */
const KNOCKS: Record<KnockId, (show: Show, knock: Knock) => void> = {
  ground: ({ audio, bits }, { at, speed }) => {
    if (speed < 1.2) return;
    audio.cue('bounce', { volume: loud(speed, 0.4), rate: 0.9 + Math.random() * 0.2 });
    bits.burst(Math.abs(at.x) < 3 ? 'dust' : 'grass', at, Math.round(clamp(speed, 2, 7)), 0.8);
  },
  wall: ({ audio, bits }, { at, speed }) => {
    audio.play('thud');
    bits.burst('dust', at, 12, 1.3, { z: at.z >= GROUND.front - 0.1 ? -1 : 0 });
    if (speed > 12) audio.cue('clank', { volume: 0.06, rate: 0.7 });
  },
  back: ({ audio }, { speed }) => audio.cue('bounce', { volume: loud(speed, 0.3), rate: 0.7 }),
  over: () => {},
  window: ({ audio, stage, lens }, { at }) => {
    stage.breakWindow(at);
    audio.cue('crash', { volume: 0.3, rate: 1.9 });
    audio.cue('clank', { volume: 0.2, rate: 1.7 });
    lens.shake(4);
    lens.slow(0.25, 0.5);
  },
  car: ({ audio, stage, lens }, { speed }) => {
    if (speed < 2) return;
    audio.cue('clank', { volume: 0.3, rate: 0.8 });
    audio.playHonk();
    stage.soundAlarm();
    lens.shake(2);
  },
  tree: ({ audio, stage }, { at }) => {
    audio.cue('wings', { volume: 0.2 });
    stage.shakeTree(at);
  },
  washing: ({ audio, stage }) => {
    audio.cue('whoosh', { volume: 0.2, rate: 0.7 });
    stage.swingSheets();
  },
  drain: ({ audio, bits }, { at }) => {
    audio.cue('splash', { volume: 0.3 });
    bits.burst('splash', at, 16, 1.2);
  },
  stumps: ({ audio, stage, lens }, knock) => {
    if (knock.kind !== 'stumps') return;
    audio.cue('wicket', { volume: 0.4 });
    stage.scatterStumps(knock.end, knock.speed, Math.sign(knock.at.x || 1));
    lens.shake(3);
    lens.slow(0.3, 0.45);
  },
};

type Reaction<K extends RallyEvent['kind']> = (show: Show, event: RallyEvent & { kind: K }, rally: Rally) => void;

const swing: Reaction<'swing'> = ({ audio, lens, bits }, { meeting: { quality, perfect, edge } }, { ball, swungAs }) => {
  if (!quality) return audio.cue('bat-miss', { volume: 0.22 });
  if (edge) return audio.cue('bat-hit', { volume: 0.12, rate: 1.7 });
  audio.cue('bat-hit', { volume: 0.16 + quality * 0.34, rate: perfect ? 0.92 : 1.18 - quality * 0.14 });
  if (!perfect || swungAs === 'defend') return;
  bits.burst('spark', ball.p, 10, 2.6);
  const big = swungAs !== 'push';
  lens.freeze(big ? 0.07 : 0.03);
  if (!big) return;
  lens.shake(2.5);
  lens.slow(0.28, 0.32);
};

const cue = (name: Cue, volume: number, rate = 1) => ({ audio }: Show): void => audio.cue(name, { volume, rate });

const REACTIONS: { [K in RallyEvent['kind']]: Reaction<K> } = {
  knock: (show, { knock }) => KNOCKS[knock.kind](show, knock),
  swing,
  pads: ({ audio, call, contest, troupe }, _event, { ball }) => {
    audio.play('thud');
    if (!contest.usBatting) return;
    troupe.appeal();
    call(oneOf(APPEALS), { ...ball.p, y: 2, z: 12 }, 'info');
  },
  dog: ({ audio, call }, _event, { dog }) => {
    audio.cue('bark', { volume: 0.3 });
    call('Third Man has it.', { ...dog.p, y: 1 }, 'gold');
  },
  run: cue('tap', 0.12, 1.2),
  legside: ({ say }) => say('That is the leg side, and the tent. Nothing counts there.'),
  gather: cue('tap', 0.14, 0.7),
  throw: cue('whoosh', 0.14, 1.3),
  dive: ({ audio, bits }, { who }) => {
    audio.cue('grunt', { volume: 0.12 });
    bits.burst('dust', { ...who.p, y: 0.1 }, 14, 1.6);
  },
  skier: cue('whoosh', 0.1, 0.6),
  catch: ({ audio, lens, count, contest }) => {
    audio.cue('tap', { volume: 0.4, rate: 0.6 });
    lens.slow(0.35, 0.3);
    if (!contest.usBatting) count('catches');
  },
  drop: ({ audio, call, crowd }, { who }) => {
    audio.cue('groan', { volume: 0.2 });
    crowd.groan(0.8);
    call(oneOf(DROPPED), { ...who.p, y: 2 }, 'bad');
  },
  clash: ({ audio, bits, call, crowd, lens }, { who }) => {
    audio.play('thud');
    audio.cue('grunt', { volume: 0.2 });
    bits.burst('dust', { ...who.p, y: 0.6 }, 22, 2);
    lens.shake(1.5);
    crowd.groan(0.8);
    call(oneOf(COLLIDED), { ...who.p, y: 2 }, 'gold');
  },
  over: () => {},
};

/** Shows and sounds one thing that happened. */
export function react<K extends RallyEvent['kind']>(show: Show, event: RallyEvent & { kind: K }, rally: Rally): void {
  (REACTIONS[event.kind as K] as Reaction<K>)(show, event, rally);
}

/** The noise of the crowd while a ball is in play: louder the higher and faster it goes. */
export const tension = ({ ball, stage }: Rally): number => stage === 'live' ? clamp(0.05 + ball.p.y * 0.012 + speedOf(ball) * 0.003, 0.05, 0.22) : 0.05;
