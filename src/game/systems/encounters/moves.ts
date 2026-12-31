import type Phaser from 'phaser';
import { DEPTH_AIR, DEPTH_CEILING } from '../depth.ts';
import { LIFE_ATLAS } from '../crowd/figure.ts';
import type { Point } from '../world.ts';
import type { Actor } from './actor.ts';
import type { Stage } from './stage.ts';

const gap = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
/** A short leap that leaves his feet where they are. */
export function hop({ world: { scene, player } }: Stage, height = 6): void {
  const ground = player.originY;
  scene.tweens.add({
    targets: player, originY: ground + height / player.height, duration: 120, yoyo: true, ease: 'Quad.easeOut',
    onComplete: () => player.setOrigin(player.originX, 1), onStop: () => player.setOrigin(player.originX, 1),
  });
}

// --- Things that get away ---

const SHEETS = { count: 6, seconds: 34, reach: 13, lost: 185 } as const;

/** Six sheets of paper, already on the ground, and one wind. Walking into a sheet is catching it. Calls back with how many he got. */
export function chasePapers(stage: Stage, done: (caught: number) => void): void {
  const { world: { player, audio, scene, float }, at } = stage;
  const sheets = Array.from({ length: SHEETS.count }, (_, i) => {
    const image = stage.things['sheet' + i];
    return { image, x: image.x, y: image.y, phase: i * 1.7 };
  });
  let [left, caught, age]: [number, number, number] = [SHEETS.seconds, 0, 0];
  stage.every(dt => {
    age += dt;
    left -= dt;
    // The first gust is the worst. After that it mostly blows them round in circles, with a lull in between to pick something up.
    const gust = Math.max(0, Math.sin(age * 1.5)) * (age < 2 ? 95 : 50);
    for (const sheet of [...sheets]) {
      const heading = sheet.phase + age * 0.4;
      sheet.x += Math.cos(heading) * gust * dt;
      sheet.y += Math.sin(heading) * gust * 0.5 * dt;
      const lift = Math.abs(Math.sin(age * 4 + sheet.phase)) * gust * 0.14;
      sheet.image.setPosition(Math.round(sheet.x), Math.round(sheet.y - lift)).setDepth(sheet.y).setFrame(`sheet:${gust > 12 ? Math.floor(age * 7 + sheet.phase) % 3 : 0}`);
      const held = age > 0.8 && gap(sheet, player) < SHEETS.reach;
      if (!held && gap(sheet, at) < SHEETS.lost) continue;
      sheets.splice(sheets.indexOf(sheet), 1);
      sheet.image.setVisible(false);
      if (held) {
        caught++;
        audio.cue('pop', { rate: 0.9 + caught * 0.08 });
        float(`${caught} of ${SHEETS.count}`, 'good');
      }
    }
    stage.task('Catch the papers', `${caught} of ${SHEETS.count} · walk into them`, left / SHEETS.seconds);
    if (sheets.length && left > 0) return false;
    if (caught === SHEETS.count) scene.cameras.main.shake(60, 0.001);
    done(caught);
    return true;
  });
}

const BALLOON = { height: 30, reach: 21, catch: 13, seconds: 40, range: 120 } as const;

/** It drifts along at the height of a good jump. E under it is a jump. */
export function chaseBalloon(stage: Stage, done: (caught: boolean) => void): void {
  const { world, at } = stage;
  const balloon = stage.things.balloon;
  const shade = world.scene.add.image(balloon.x, at.y, 'shadow').setDepth(3).setDisplaySize(14, 5);
  stage.things.shade = shade;
  const under = { x: balloon.x, y: at.y + 2 };
  let [age, left, over]: [number, number, boolean | null] = [0, BALLOON.seconds, null];
  const spot = stage.offer({
    id: 'encounter-balloon', radius: BALLOON.reach, at: under, prompt: () => over === null ? 'Jump' : null,
    use: () => {
      hop(stage, 11);
      if (gap(under, world.player) <= BALLOON.catch) return void (over = true);
      world.audio.cue('whoosh');
      world.float('Nearly', 'info');
    },
  });
  stage.every(dt => {
    age += dt;
    left -= dt;
    under.x = at.x + Math.sin(age * 0.6) * BALLOON.range + Math.sin(age * 1.3) * 12;
    under.y = at.y + 1 + Math.sin(age * 0.9) * 9;
    if (left <= 0) over = false;
    balloon.setPosition(Math.round(under.x), Math.round(under.y - BALLOON.height + Math.sin(age * 2) * 2)).setDepth(DEPTH_CEILING);
    shade.setPosition(balloon.x, under.y);
    stage.task('Catch the balloon', 'Get under it, then E to jump', left / BALLOON.seconds, under);
    if (over === null) return false;
    stage.withdraw(spot);
    shade.setVisible(false);
    done(over);
    return true;
  });
}

/** What was let go goes up, and is soon somebody else’s. */
export function flyAway(stage: Stage, image: Phaser.GameObjects.Image): void {
  stage.every(dt => {
    image.setPosition(image.x + 14 * dt, image.y - 46 * dt).setDepth(DEPTH_AIR);
    return image.y < stage.at.y - 260;
  });
}

// --- Things to stay beside ---

export interface Beside { near: number; far: number; seconds: number; title: string; hint: string }

/**
 * Keeps him at the side of something that moves: not on top of it and not across the road from it.
 * `move` moves it and gets how far along he is.
 */
export function stayBeside(stage: Stage, at: () => Point, { near, far, seconds, title, hint }: Beside, move: (dt: number, progress: number, how: 'close' | 'good' | 'off') => void, done: () => void): void {
  const { world: { player, audio } } = stage;
  let held = 0;
  let sung = 0;
  stage.every(dt => {
    const away = gap(at(), player);
    const how = away < near ? 'close' : away > far ? 'off' : 'good';
    held = Math.max(0, held + (how === 'good' ? dt : how === 'close' ? -dt * 1.6 : -dt * 0.25));
    move(dt, held / seconds, how);
    if (Math.floor(held) > sung) audio.cue('tick', { rate: 0.9 + held / seconds * 0.5 });
    sung = Math.floor(held);
    stage.task(title, how === 'close' ? 'Too close' : how === 'off' ? hint : 'Good. Stay there', held / seconds, at());
    if (held < seconds) return false;
    done();
    return true;
  });
}

// --- Keeping goal ---

export interface Shooting { shots: number; seconds: number; strikers: readonly string[] }

const GOAL = { half: 37, reach: 12, from: 104 } as const;

/** He stands on the line and the ball comes at him. Where he stands is what counts. */
export function keepGoal(stage: Stage, { shots, seconds, strikers }: Shooting, done: (saved: number) => void): void {
  const { world: { player, audio, float, state } } = stage;
  const { ball, goal } = stage.things;
  const line = goal.y + 5;
  let [shot, saved]: [number, number] = [0, 0];

  const kick = (): void => {
    const striker = stage.people[strikers[shot % strikers.length]];
    const [fromX, fromY] = [striker.x, striker.y + 4];
    // Never exactly where he already is.
    const side = (shot * 37 + state.day * 13) % 7 / 6 * 2 - 1;
    const target = goal.x + (Math.abs(goal.x + side * GOAL.half - player.x) < 9 ? -side || 1 : side) * (GOAL.half - 5);
    striker.act = 'cheer';
    audio.play('kick');
    let age = 0;
    stage.every(dt => {
      age += dt;
      const way = Math.min(1, age / seconds);
      const [x, y] = [fromX + (target - fromX) * way, fromY + (line - fromY) * way];
      ball.setPosition(Math.round(x), Math.round(y - Math.sin(way * Math.PI) * 15)).setDepth(y).setFrame(`ball:${Math.floor(age * 12) % 2}`);
      if (way < 1) return false;
      striker.act = 'stand';
      land(target);
      return true;
    });
  };

  const land = (x: number): void => {
    const stopped = Math.abs(player.x - x) < GOAL.reach && Math.abs(player.y - line) < 14;
    shot++;
    if (stopped) saved++;
    audio.cue(stopped ? 'bounce' : 'groan');
    if (stopped) hop(stage, 5);
    float(stopped ? 'Saved' : 'Goal', stopped ? 'good' : 'bad');
    ball.setPosition(Math.round(stopped ? x + 14 : x), stopped ? line + 16 : line - 9);
    stage.wait(1.1, shot < shots ? ready : () => done(saved));
  };

  const ready = (): void => {
    const { x, y } = stage.people[strikers[shot % strikers.length]];
    ball.setPosition(x, y + 4).setDepth(y + 4);
    stage.task(`Shot ${shot + 1} of ${shots}`, `${saved} saved · watch his feet, then move`);
    stage.wait(0.9, kick);
  };

  stage.task('Stand on the line', 'Under the bar', undefined, { x: goal.x, y: line });
  stage.every(() => {
    if (Math.abs(player.x - goal.x) > GOAL.half + 6 || Math.abs(player.y - line) > 13) return false;
    ready();
    return true;
  });
}

// --- Taking somebody somewhere ---

const WAYS = ['to the right', 'below you', 'to the left', 'above you'];
/** Which way somebody is calling from, in words. */
export const direction = (from: Point, to: Point): string => WAYS[(Math.round(Math.atan2(to.y - from.y, to.x - from.x) / (Math.PI / 2)) + 4) % 4];

/** Somebody small follows him until he has found whoever is looking. */
export function bringTo(stage: Stage, follower: Actor, goal: Actor, title: string, done: () => void): void {
  const { player } = stage.world;
  follower.follow(player, 17, 60);
  stage.focus = follower;
  stage.every(() => {
    stage.task(title, `She is calling from ${direction(player, goal)}`);
    if (follower.distance(goal) > 44) return false;
    follower.walk({ x: goal.x + (follower.x < goal.x ? -11 : 11), y: goal.y + 1 }, 80);
    done();
    return true;
  });
}

// --- Birds ---

const ROUND = { x: 92, y: 30, height: 74 } as const;

/** A flock going round. The better the whistle, the more of them come down to where they live. */
export function flock(stage: Stage, count: number, to: Point): void {
  const birds = Array.from({ length: count }, () => stage.world.scene.add.image(0, 0, LIFE_ATLAS, 'pigeon:2').setOrigin(0.5, 1).setDepth(DEPTH_AIR));
  for (const [i, bird] of birds.entries()) stage.things['bird' + i] = bird;
  let age = 0;
  stage.every(dt => {
    age += dt;
    for (const [i, bird] of birds.entries()) {
      const landed = i < Math.round(stage.progress * count);
      const angle = age * 1.5 + i * 0.42;
      const goal = landed ? { x: to.x - 15 + i % 5 * 7, y: to.y - 52 + i % 2 * 3 } : { x: stage.at.x + Math.cos(angle) * (ROUND.x + i % 4 * 7), y: stage.at.y - ROUND.height + Math.sin(angle) * ROUND.y + i % 3 * 6 };
      const step = Math.min(1, dt * (age < 0.1 ? 60 : 3.4));
      const [dx, dy] = [(goal.x - bird.x) * step, (goal.y - bird.y) * step];
      bird.setPosition(bird.x + dx, bird.y + dy).setFlipX(dx < 0).setFrame(`pigeon:${landed && Math.abs(dy) < 0.3 ? Math.floor(age * 2 + i) % 5 ? 0 : 1 : 2 + Math.floor(age * 9 + i) % 2}`);
    }
  });
}
