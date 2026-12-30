import type Phaser from 'phaser';
import type { MinigameId } from './base.ts';
import { Auction } from './auction.ts';
import { BoutGame } from './bout.ts';
import { ClubGame } from './clubs.ts';
import { Counter } from './counter.ts';
import { Cricket } from './cricket.ts';
import { SwingGame } from './swing.ts';
import { PuffContest } from './golgappa.ts';
import { DateScene } from './date.ts';
import { Dinner } from './dinner.ts';
import { Golf } from './golf.ts';
import { GymGame } from './gym.ts';
import { KiteGame } from './kite.ts';
import { Metro } from './metro.ts';
import { Outing } from './outing.ts';
import { Packing } from './packing.ts';
import { Runway } from './runway.ts';
import { TrayGame } from './tray.ts';
import { Queue } from './queue.ts';
import { Kitchen } from './kitchen.ts';
import { Rangoli } from './rangoli.ts';
import { Rush } from './rush.ts';
import { TempoGame } from './tempo.ts';
import { Valet } from './valet.ts';

type MinigameClass = new () => Phaser.Scene;

/** Scenes are created the first time they are played. A missing entry simply cannot be started yet. */
export const minigames: Partial<Record<MinigameId, MinigameClass>> = {
  cricket: Cricket,
  kite: KiteGame,
  golgappa: PuffContest,
  bout: BoutGame,
  clubs: ClubGame,
  swing: SwingGame,
  gym: GymGame,
  rush: Rush,
  queue: Queue,
  counter: Counter,
  golf: Golf,
  date: DateScene,
  dinner: Dinner,
  auction: Auction,
  rangoli: Rangoli,
  kitchen: Kitchen,
  metro: Metro,
  outing: Outing,
  packing: Packing,
  tray: TrayGame,
  runway: Runway,
  valet: Valet,
  tempo: TempoGame,
};
