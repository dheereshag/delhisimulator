import { Howler } from 'howler';
import { seasonOf } from '../../calendar.ts';
import { MusicPlayer } from '../../music/player.ts';
import type { Life, Street } from './street.ts';

const GATE = { x: 627, y: 1030 } as const;
const HEARD_FROM = 165;
const LOUDEST = 0.75;
const HOURS = { from: 7, to: 22.5 } as const;

/** Whoever is practising behind the locked gate. Only heard close by, and not over his own radio. */
export class Practice implements Life {
  private readonly street: Street;
  private player: MusicPlayer | null = null;
  private level = 0;

  constructor(street: Street) {
    this.street = street;
  }

  update(): void {
    const next = this.loudness();
    if (Math.abs(next - this.level) < 0.02 && (next > 0 || this.level === 0)) return;
    this.level = next;
    if (next > 0) this.start();
    this.player?.setVolume(next);
    if (!next) this.player?.tune(null);
  }

  private loudness(): number {
    const { state, player } = this.street.world;
    const { hour } = this.street;
    if (state.muted || state.life.radio.station || state.phase !== 'exploring' || hour < HOURS.from || hour > HOURS.to) return 0;
    const near = Math.max(0, 1 - Math.hypot(player.x - GATE.x, player.y - GATE.y) / HEARD_FROM);
    return LOUDEST * near ** 1.5;
  }

  /** The browser's audio only exists once the first sound has been made. */
  private start(): void {
    if (!Howler.ctx) return;
    this.player ??= new MusicPlayer(Howler.ctx, () => ({ hour: Math.floor(this.street.hour), season: seasonOf(this.street.world.state.day).id, raining: false }));
    this.player.tune('akash');
  }

  destroy(): void {
    this.player?.destroy();
  }
}
