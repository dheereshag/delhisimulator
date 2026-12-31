import type { TableView } from './life/property/bargain.ts';
import type { Sprite } from './art/pix.ts';
import type { SheetView } from './life/garage/desk.ts';
import type { TalkView } from './life/dating/script.ts';
import type { GymView, HouseId } from './life/gym.ts';
import type { GateView } from './life/outings/gate.ts';
import type { DayCard } from './life/quests/morning.ts';
import type { Leaf } from './life/quests/pages.ts';
import type { Anchors, GameCommands, SimSnapshot } from './types.ts';

export type Tone = 'good' | 'bad' | 'info' | 'gold';

/** A line in the on-screen objectives. */
export interface Tracked {
  title: string;
  detail?: string;
  /** 0 to 1 draws a bar. */
  progress?: number;
  tone?: Tone;
  icon?: string;
  /** Marked on the mini-map and the street map. */
  target?: { x: number; y: number };
  /** Lower comes first. Timed things use 0, stories 10, daily tasks 20. */
  order?: number;
  /** Nobody has said yes to it yet: one of these at a time, and the arrow does not follow it. */
  offer?: boolean;
  /** How things stand, with nowhere to go for it. The arrow looks past it at the next line. */
  standing?: boolean;
  /** What he is doing needs his eyes on the upper right: the only line for now, and down beside the small map. */
  alone?: boolean;
}

/** Everything shown over a minigame. */
export interface MinigameView {
  title: string;
  /** Big figures along the top, such as ['Runs', '34/2']. */
  stats?: ReadonlyArray<readonly [label: string, value: string]>;
  /** One line at the bottom about the controls or what just happened. */
  hint?: string;
  /** A large word in the middle, such as SIX!. Changing it replays its animation. */
  shout?: string;
  tone?: Tone;
  meters?: ReadonlyArray<{ label: string; value: number; tone?: Tone }>;
  /** People talk during it, so what they say stays on the screen. */
  spoken?: boolean;
}

/** A full-width announcement that waits to be dismissed. */
export interface Card {
  title: string;
  kicker?: string;
  lines: string[];
  icon?: string;
  /** Something larger than an icon, such as a photograph. */
  picture?: { name: string; draw: () => Sprite };
  tone?: Tone;
  button?: string;
}

export type HomeView = 'guitar' | 'typing' | 'tv' | 'books' | 'photos' | 'almanac';

export type HudEvent =
  | { type: 'toast'; title: string; text?: string; tone?: Tone; icon?: string }
  | { type: 'float'; text: string; x: number; y: number; tone?: Tone }
  | { type: 'track'; id: string; item: Tracked | null }
  | { type: 'minigame'; view: MinigameView | null }
  | { type: 'phone'; app?: string }
  /** The office computer, or a lesson on his own. */
  | { type: 'desk'; mode: 'work' | 'study' }
  | { type: 'card'; card: Card }
  /** A scene that is being told: its title, and what happens in it that nobody says, and whether it waits for an answer. Null when it is over. */
  | { type: 'scene'; scene: { title: string; text: string; asks?: boolean } | null }
  /** Something to read or argue with at a gym: the price list, the records, a telephone call, a form. */
  | { type: 'gym'; view: GymView; house: HouseId }
  /** Something of his own at home that he sits down to. */
  | { type: 'home'; view: HomeView }
  /** The map in the ticket hall, or null to walk away from it. */
  | { type: 'metro'; view: GateView | null }
  /** The price sheet on the bonnet, or null to take it away. */
  | { type: 'pricesheet'; view: SheetView | null }
  /** The calculator on the table between him and somebody who is selling a home. */
  | { type: 'bargain'; view: TableView | null }
  /** Pages of his story, one after another. */
  | { type: 'page'; leaves: readonly Leaf[] }
  /** The papers on the notice board in the market. */
  | { type: 'board' }
  /** Yesterday and today at a glance. The street does not wait for it. */
  | { type: 'morning'; card: DayCard | null }
  /** What somebody says across a table, and what he could answer. Null when nobody is talking. */
  | { type: 'talk'; view: TalkView | null };

type SnapshotListener = (snapshot: SimSnapshot) => void;

export class GameBridge {
  private listeners = new Set<SnapshotListener>();
  private lastSnapshot: SimSnapshot | null = null;
  private commands: GameCommands | null = null;
  /** Set by the HUD; called on every frame with where the popups belong. */
  onAnchors: ((anchors: Anchors) => void) | null = null;
  private eventListener: ((event: HudEvent) => void) | null = null;
  /** Events from before the HUD was ready. */
  private waiting: HudEvent[] = [];

  /** One-off things for the HUD to show, as opposed to the snapshot it always reflects. */
  emit(event: HudEvent): void {
    if (this.eventListener) this.eventListener(event);
    else if (this.waiting.length < 50) this.waiting.push(event);
  }

  listen(listener: ((event: HudEvent) => void) | null): void {
    this.eventListener = listener;
    if (listener) this.waiting.splice(0).forEach(listener);
  }

  subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    if (this.lastSnapshot) {
      listener(this.lastSnapshot);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  publish(snapshot: SimSnapshot): void {
    this.lastSnapshot = snapshot;
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  bindCommands(commands: GameCommands): void {
    this.commands = commands;
  }

  unbindCommands(): void {
    this.commands = null;
  }

  getCommands(): GameCommands | null {
    return this.commands;
  }
}
