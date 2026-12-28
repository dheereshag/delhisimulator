import type { Anchors, GameCommands, SimSnapshot } from './types.ts';

type SnapshotListener = (snapshot: SimSnapshot) => void;

export class GameBridge {
  private listeners = new Set<SnapshotListener>();
  private lastSnapshot: SimSnapshot | null = null;
  private commands: GameCommands | null = null;
  /** Set by the HUD; called on every frame with where the popups belong. */
  onAnchors: ((anchors: Anchors) => void) | null = null;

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
