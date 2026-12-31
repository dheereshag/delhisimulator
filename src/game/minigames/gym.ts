import Phaser from 'phaser';
import type { Cast } from '../art/gym/moves/shot.ts';
import { FINISH } from '../art/gym/gear.ts';
import { inVest, regular, type RegularId } from '../art/gym/regulars.ts';
import { BOARDS, paintSet, SET } from '../art/gym/sets.ts';
import { boats, road, STRIP, television } from '../art/gym/wall.ts';
import { note, paintScore } from '../art/gym/writing.ts';
import type { Pix } from '../art/pix.ts';
import type { MinigameView, Tone } from '../bridge.ts';
import { figureOf } from '../life/body.ts';
import type { HouseId } from '../life/gym.ts';
import { firstLoad, repsFor, STATIONS, strainOf, valueOf, type StationId } from '../life/gym/training.ts';
import { pastTen } from '../life/gym/people.ts';
import { allWeighed } from '../life/gym/plates.ts';
import { daylight } from '../simulation.ts';
import { dayRoll } from '../weather.ts';
import { Minigame, type MinigameResult } from './base.ts';
import type { Cycle } from './gym/cycle.ts';
import type { Beat, Drill, Hands, Key } from './gym/drill.ts';
import { Picture, canvas } from './gym/picture.ts';
import type { Plank } from './gym/plank.ts';
import type { Row } from './gym/row.ts';
import { DRILLS, goalOf, type MoveId } from './gym/stations.ts';
import { counted, feelOf, MOTHER, onFault, verdict, VICKY } from './gym/voices.ts';

export interface GymStart { house: HouseId; station: MoveId; coach: boolean }

const KEYS: Record<string, Key> = { LEFT: 'left', A: 'left', RIGHT: 'right', D: 'right', UP: 'up', W: 'up', DOWN: 'down', S: 'down', SPACE: 'space', E: 'help' };
const SPOTTERS: Record<HouseId, RegularId> = { popular: 'hari', fittown: 'tanvi', twentyfour: 'harish' };
const FRAME_TIME = 1 / 30;
const WALL_TIME = 1 / 10;
/** What somebody else is brave enough to put on. */
const VICKYS = 60;
/** Room under his feet at the bottom of the screen. */
const FLOOR = 50;
/** What he is told hangs lower where something is already on the wall, or he is lying down. */
const NOTE_LOWER: Partial<Record<MoveId, number>> = { bench: 28, row: 44, cycle: 40 };
const DEPTH = { set: 0, wall: 2, board: 3, note: 20 } as const;

/** One set at one station, from close by. Nothing on the screen but him, the iron, and a wall to write on. */
export class GymGame extends Minigame {
  private start!: GymStart;
  private picture!: Picture;
  private drill!: Drill;
  private phase: 'loading' | 'working' | 'done' = 'loading';
  private weight = 0;
  private readonly held = new Set<Key>();
  private pressed: Key[] = [];
  private frameIn = 0;
  private wallIn = 0;
  private noteUntil = 0;
  private lastHint = '';
  private lastCount = -1;
  private shout: { text: string; tone: Tone } = { text: '', tone: 'gold' };
  private lines = 0;
  private clock = 0;

  constructor() {
    super('gym');
  }

  protected begin(): void {
    this.start = this.options as unknown as GymStart;
    Object.assign(this, { phase: 'loading', pressed: [], frameIn: 0, wallIn: 0, noteUntil: 0, lastHint: '', lastCount: -1, shout: { text: '', tone: 'gold' }, lines: 0, clock: 0 });
    this.held.clear();
    const { station } = this.start;
    this.weight = station === 'spot' ? VICKYS : firstLoad(this.state, station);
    this.paint();
    this.listen();
    this.ready();
  }

  protected score(): number {
    return this.drill?.reps ?? 0;
  }

  /** Walking off with Esc, in the middle or after the last one, still counts for what he did. */
  protected finish(result: MinigameResult): void {
    const { reps = 0, form = 0, share = 0, spotted = false, setup } = this.drill ?? {};
    if (!setup || this.phase === 'loading') return super.finish(result);
    const answered = Number(this.start.station === 'plank' && (this.drill as Plank).answered);
    super.finish({ ...result, won: form * share > 0.6, score: Math.round(100 * valueOf(form, share, setup.strain)), extra: { form, share, reps, load: this.weight, spotted: Number(spotted), answered } });
  }

  // --- The room ---

  private paint(): void {
    const { house, station } = this.start;
    const horizon = station === 'bench' ? 176 : 236;
    canvas(this, 'gym-set', paintSet(house, { horizon, day: daylight(this.state.minuteOfDay) }));
    this.add.image(0, 0, 'gym-set').setOrigin(0).setDepth(DEPTH.set);
    const cast: Cast = {
      lifter: inVest(figureOf(this.state)), other: regular(station === 'spot' ? 'vicky' : SPOTTERS[house]), finish: FINISH[house], load: this.weight,
    };
    this.picture = new Picture(this, station, cast);
    this.aim();
    this.scale.on('resize', this.aim, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.aim, this);
      this.audio.quiet();
    });
  }

  private aim(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(0x14101a).setRoundPixels(true).setScroll(Math.round(SET.foot[0] - width / 2), SET.foot[1] + FLOOR - height);
  }

  private listen(): void {
    for (const [name, key] of Object.entries(KEYS)) {
      this.press(name, () => {
        this.held.add(key);
        this.pressed.push(key);
      });
      this.input.keyboard!.on('keyup-' + name, () => this.held.delete(key));
    }
    this.press('ENTER', () => this.pressed.push('help'));
    this.game.events.on(Phaser.Core.Events.BLUR, this.letGo, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(Phaser.Core.Events.BLUR, this.letGo, this));
    this.audio.bed(this.start.house === 'popular' ? 'traffic' : 'crowd', this.start.house === 'twentyfour' ? 0.015 : 0.05);
  }

  /** Another window has his keys now, and will not say when they are released. */
  private letGo(): void {
    this.held.clear();
  }

  // --- Before ---

  /** Popular's plates are marked 20 by somebody who was in a hurry, so the bar has opinions. */
  private ready(): void {
    const { house, station, coach } = this.start;
    const odd = house === 'popular' && !allWeighed(this.state) ? dayRoll(this.state.day, 61) * 2 - 1 : 0;
    const strain = station === 'spot' ? 0.8 : strainOf(this.state, station, this.weight) * (1 + 0.05 * odd);
    this.drill = new DRILLS[station]({ load: this.weight, strain, goal: goalOf(station, this.weight, repsFor(strain)), coach, wonky: odd * 0.7, roll: Math.random });
    this.picture.load(this.weight);
    this.writeBoard();
    this.writeWall();
  }

  private choose(): void {
    const { station } = this.start;
    for (const key of this.pressed.splice(0)) {
      if (key === 'help' || key === 'space') return this.go();
      if (station === 'spot') continue;
      const { loads } = STATIONS[station];
      const step = Number(key === 'right' || key === 'up') - Number(key === 'left' || key === 'down');
      const next = loads[Math.max(0, Math.min(loads.length - 1, loads.indexOf(this.weight) + step))];
      if (next === this.weight) continue;
      this.weight = next;
      this.audio.cue('clank', { volume: 0.1, rate: step > 0 ? 0.95 : 1.15 });
      this.ready();
    }
  }

  private go(): void {
    this.phase = 'working';
    this.audio.cue('pop', { volume: 0.08, rate: 0.7 });
    this.picture.cloud(0, -70, 16);
    this.writeBoard();
    if (this.start.station === 'spot') this.say(VICKY[0], 3);
  }

  // --- During ---

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.clock += dt;
    if (this.phase === 'loading') this.choose();
    else if (this.phase === 'working') this.work(dt);
    else if (this.pressed.splice(0).some(key => key === 'help' || key === 'space')) this.leave();
    this.frameIn -= dt;
    if (this.frameIn <= 0) {
      this.frameIn = FRAME_TIME;
      this.picture.draw(this.drill);
    }
    this.wallIn -= dt;
    if (this.wallIn <= 0) {
      this.wallIn = WALL_TIME;
      this.writeWall();
    }
    if (this.noteUntil && this.clock > this.noteUntil) this.hush();
    this.tell();
  }

  private work(dt: number): void {
    const hands: Hands = { held: this.held, pressed: this.pressed.splice(0) };
    this.drill.step(dt, hands);
    for (const beat of this.drill.beats.splice(0)) this.react(beat);
    if (this.drill.reps !== this.lastCount) this.writeBoard();
    if (this.start.station === 'plank') this.mother(this.drill as Plank);
  }

  private react(beat: Beat): void {
    const { house, station } = this.start;
    SOUNDS[beat.type]?.(this, beat.force);
    if (beat.type === 'end') return this.stop(beat);
    if (beat.type === 'rep' || beat.type === 'hill' || (beat.type === 'step' && station === 'treadmill')) {
      const words = station === 'spot' ? VICKY[this.drill.reps] : counted(house, station, this.drill.reps, pastTen(this.state));
      if (words) this.say(words, 1.8);
      return;
    }
    const words = onFault(house, beat);
    if (words) this.say(words, 2.2);
  }

  /** Something heavy met something that was not going to move. */
  jolt(force: number): void {
    this.cameras.main.shake(90 + 160 * force, 0.0012 + 0.0055 * force);
    if (force > 0.5) this.picture.cloud(0, 0, Math.round(26 * force));
  }

  get sounds(): Minigame['audio'] {
    return this.audio;
  }

  private mother({ answered, talk }: Plank): void {
    const next = MOTHER[this.lines];
    if (!answered || !next || talk < next[0]) return;
    this.lines++;
    this.say(next[1], 3);
  }

  // --- After ---

  private stop({ words }: Beat): void {
    this.phase = 'done';
    this.pressed = [];
    const { form, share } = this.drill;
    const value = form * share;
    this.writeBoard();
    this.say(words && share < 1 && words !== 'Time' ? `${words}. ${verdict(this.start.house, value)}` : verdict(this.start.house, value), 9);
    const word: [string, Tone] = value > 0.86 ? ['Clean', 'gold'] : value > 0.6 ? ['Good set', 'good'] : value > 0.3 ? ['Done', 'info'] : ['Not today', 'bad'];
    this.shout = { text: word[0], tone: word[1] };
    if (value > 0.6) this.audio.cue('level-up', { volume: 0.09, rate: 1.1 });
    this.time.delayedCall(5200, () => this.leave());
  }

  private leave(): void {
    this.finish({ finished: true, won: false, score: 0 });
  }

  // --- Writing on things ---

  private writeBoard(): void {
    const { house, station } = this.start;
    const board = BOARDS[house];
    const { reps, strokes, setup: { goal, strain } } = this.drill;
    this.lastCount = reps;
    const [big, ...unit] = (station === 'spot' ? `${VICKYS} kg` : bigUnit(station, this.weight)).split(' ');
    const best = this.state.life.gym.records[station];
    const below = [this.phase === 'loading' && station !== 'spot' ? feelOf(strain) : '', best ? `best ${bigUnit(station as StationId, best.load)}` : station === 'spot' ? 'not his arms' : 'no best yet'];
    this.stick('gym-board', paintScore(board, { big, unit: unit.join(' '), count: reps, strokes: strokes.length ? strokes : Array.from({ length: reps }, () => 1), goal, below: below.filter(Boolean).join('\n') }), board.x, board.y, DEPTH.board);
  }

  private writeWall(): void {
    const { station, house } = this.start;
    const { ink } = BOARDS[house];
    const drill = this.drill;
    const light = house === 'fittown' ? '#ffffff' : ink;
    if (station === 'cycle') {
      const { at, length, gear } = drill as Cycle;
      this.stick('gym-wall', road(x => (drill as Cycle).heightAt(x), length, at, `gear ${gear}`, light), STRIP.x, STRIP.y, DEPTH.wall);
    } else if (station === 'row') {
      const { metres, ghost } = drill as Row;
      this.stick('gym-wall', boats(metres, ghost, 82, light), STRIP.x, STRIP.y, DEPTH.wall);
    } else if (station === 'treadmill') this.stick('gym-wall', television(this.clock), STRIP.x, STRIP.y, DEPTH.wall);
  }

  private say(words: string, seconds: number): void {
    const pix = note(words);
    const { width } = this.scale;
    const x = Math.min(SET.foot[0] + 44, SET.foot[0] + width / 2 - pix.w - 6);
    this.stick('gym-note', pix, x, SET.foot[1] - 166 - pix.h + (NOTE_LOWER[this.start.station] ?? 0), DEPTH.note);
    this.noteUntil = this.clock + seconds;
  }

  private hush(): void {
    this.noteUntil = 0;
    this.children.getByName('gym-note')?.destroy();
  }

  private stick(key: string, pix: Pix, x: number, y: number, depth: number): void {
    this.children.getByName(key)?.destroy();
    this.add.image(Math.round(x), Math.round(y), canvas(this, key, pix)).setOrigin(0).setDepth(depth).setName(key);
  }

  // --- The one line at the bottom ---

  private tell(): void {
    const { station } = this.start;
    const hint = this.phase === 'done' ? 'E to get up' : this.phase === 'working' ? this.drill.hint() : station === 'spot' ? 'E when he is ready' : '← → choose the weight · E begins · Esc walks away';
    const key = hint + this.shout.text;
    if (key === this.lastHint) return;
    this.lastHint = key;
    const view: MinigameView = { title: station === 'spot' ? 'Spotting Vicky' : STATIONS[station].name, hint, shout: this.shout.text, tone: this.shout.tone };
    this.hud(view);
  }
}

/** "Hill station" and "Damper 5" are read the other way round from "80 kg". */
function bigUnit(station: MoveId, load: number): string {
  if (station === 'row' || station === 'rope' || station === 'cycle') return `${load} ${STATIONS[station].unit(load).replace(/ \d+$/, '').toLowerCase()}`;
  return station === 'spot' ? `${load} kg` : STATIONS[station].unit(load);
}

type Heard = (game: GymGame, force: number) => void;
const SOUNDS: Partial<Record<Beat['type'], Heard>> = {
  rep: (game, force) => game.sounds.cue('tick', { volume: 0.1, rate: 0.8 + 0.4 * force }),
  half: game => game.sounds.cue('groan', { volume: 0.05 }),
  clang: (game, force) => {
    game.sounds.cue('clank', { volume: 0.05 + 0.13 * force, rate: 0.8 });
    game.jolt(force * 0.7);
  },
  thud: (game, force) => {
    game.sounds.cue(force > 0.6 ? 'crash' : 'clank', { volume: 0.03 + 0.07 * force, rate: 0.6 });
    if (force > 0.3) game.jolt(force);
  },
  jerk: game => {
    game.sounds.cue('clank', { volume: 0.12, rate: 0.7 });
    game.jolt(0.3);
  },
  step: game => game.sounds.playFootstep('office'),
  spot: game => game.sounds.cue('grunt', { volume: 0.09 }),
  bell: (game, force) => game.sounds.cue('bell', { volume: 0.03 + 0.05 * force, rate: 1.3 + 0.2 * force }),
  whip: (game, force) => game.sounds.cue('whoosh', { volume: 0.03 + 0.05 * force, rate: 1.4 }),
  trip: game => game.sounds.cue('skid', { volume: 0.04, rate: 1.5 }),
  buzz: game => game.sounds.cue('phone', { volume: 0.09 }),
  tick: (game, force) => game.sounds.cue('tap', { volume: 0.05, rate: 0.8 + 0.6 * force }),
  breath: game => game.sounds.cue('whoosh', { volume: 0.05, rate: 0.7 }),
  hill: game => game.sounds.cue('pop', { volume: 0.1 }),
};
