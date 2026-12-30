import type Phaser from 'phaser';
import type { AudioEngine } from '../audio.ts';
import type { HudEvent, Tone, Tracked } from '../bridge.ts';
import type { Fleet } from '../drivers.ts';
import type { Rect } from '../map.ts';
import type { MinigameId, MinigameResult } from '../minigames/base.ts';
import type { Motion } from '../riding.ts';
import type { Signal } from '../traffic.ts';
import type { Menu, SimState } from '../types.ts';

export interface Point { x: number; y: number }

/** Something E works on. Give `at` a sprite to make the spot follow it. */
export interface Spot {
  id: string;
  /** Text after "[E] ", or null while there is nothing to do. */
  prompt: string | (() => string | null);
  radius: number;
  at: Point;
  /** Also offered while on the scooter. */
  riding?: boolean;
  /** Chosen before every other spot in reach, however near that is. */
  first?: boolean;
  /** Name on the popup when a quoted line is spoken. */
  speaker?: string;
  use: () => void;
}

export interface MenuExtras {
  /** Label of the way out, or null when there is none. */
  cancel?: string | null;
  onCancel?: () => void;
  /** Hangs the title over somebody other than whoever E works on. */
  from?: { at: Point; speaker: string };
}

/** What the scene offers to the systems built on it. */
export interface World {
  readonly scene: Phaser.Scene;
  readonly state: SimState;
  readonly audio: AudioEngine;
  readonly player: Phaser.Physics.Arcade.Sprite;
  readonly scooter: Phaser.Physics.Arcade.Image;
  /** Every solid thing. Colliders for moving props can use this group. */
  readonly walls: Phaser.Physics.Arcade.StaticGroup;
  /** On his feet or riding with no menu, incident or minigame in the way. */
  readonly free: boolean;
  /** Pixels a second on the scooter. */
  readonly speed: number;
  /** Where the scooter is pointing, going and leaning. */
  readonly motion: Motion;
  /** The lights at the two crossings of the market road. */
  readonly signals: readonly Signal[];
  /** Everything on wheels near him, in `traffic.vehicles`. */
  readonly traffic: Fleet;

  /** Changes the state, brings the world up to date with any time that passed, saves, and handles fainting. */
  apply(change: (state: SimState) => SimState): void;
  /** Lets minutes pass behind a fade to black, then calls back. */
  pass(change: (state: SimState) => SimState, then?: () => void): void;

  /** A line over his head. Wrap it in double quotes to hang it over whoever he is talking to. */
  speak(words: string, ms?: number): void;
  /** Hangs a line over anybody else, such as a driver. */
  shout(words: string, at: Point, speaker: string, ms?: number): void;
  /** Something solid hits the scooter and pushes along (nx, ny), a unit vector. True when he fell off. */
  knock(nx: number, ny: number, closing: number): boolean;
  menu(menu: Menu, onChoose: (id: string) => void, extras?: MenuExtras): void;

  /** Something the map put there, by its name. Give it another texture with the same frames to change it. */
  prop(name: string): Phaser.GameObjects.Image | undefined;
  addSpot(spot: Spot): Spot;
  removeSpot(spot: Spot): void;
  addWall(rect: Rect): Phaser.Physics.Arcade.StaticBody;
  removeWall(body: Phaser.Physics.Arcade.StaticBody): void;
  /** A soft shadow under someone or something. It follows the actor when `moving`. */
  shadow(actor: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, moving?: boolean): void;
  /** A lamp's halo. Goes through timeOfDay() like the street lights unless `always` is set. */
  glow(x: number, y: number, scale: number, options?: { tint?: number; always?: boolean }): Phaser.GameObjects.Image;

  /** Puts him on his feet somewhere else, on this map or on a stage. */
  teleport(x: number, y: number): void;
  /** The same, but he keeps the scooter he is riding or pushing, and its speed. */
  rideTo(x: number, y: number): void;
  /** Both hands are busy with something: he stands still, and nothing else answers to E. `free` is false meanwhile. */
  occupy(busy: boolean): void;
  /** Sits him down at a desk to work until E, or until the shift ends. */
  sit(at: Point): void;
  /** Leaves the scooter where it stands. Does nothing on foot. */
  dismount(): void;

  /** Stands whatever he uses now somewhere else, and draws it as it is today. */
  park(x: number, y: number, heading?: number): void;
  /** Gets on it, with everything that goes with that. */
  mount(): void;
  /** Draws it again while he is on it, after something about it has changed. */
  dress(): void;

  toast(title: string, options?: { text?: string; tone?: Tone; icon?: string }): void;
  /** Small rising text, such as +₹40, at a world position or over his head. */
  float(text: string, tone?: Tone, at?: Point): void;
  /** Adds, updates or removes (null) a line in the on-screen objectives and its marker on the map. */
  track(id: string, item: Tracked | null): void;
  hud(event: HudEvent): void;

  play(id: MinigameId, data: Record<string, unknown>, done: (result: MinigameResult) => void): void;
  /** After he has moved house. The scene starts again with everything he owns in its new place, and him at `at`. */
  settle(change: (state: SimState) => SimState, at: Point): void;
}

/** One feature. Every method is optional, and create() runs again after a scene restart. */
export interface System {
  create?(): void;
  /** Each frame, menus and incidents included. Check world.free before reacting to the player. */
  update?(dt: number): void;
  /** After any amount of game time has passed. */
  time?(before: SimState): void;
  /** Whenever lighting changes: 0 at night, 1 in full daylight. */
  light?(day: number): void;
  /** Commands from the phone. Return true when handled. */
  command?(action: string, arg?: string): boolean;
  destroy?(): void;
}
