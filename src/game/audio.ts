import { Howl, Howler } from 'howler';
import type { ZoneId } from './types.ts';

Howler.autoSuspend = false; // keeps isUnlocked() true once sound is unlocked

function sound(name: string, volume: number, loop = false): Howl {
  return new Howl({ src: [`sounds/${name}.wav`], volume, loop });
}

type LoopName = 'fan' | 'purifier' | 'engine' | 'cooking' | 'typing';
type EffectName = 'switch' | 'wake' | 'snooze' | 'cash' | 'doorOpen' | 'doorClose' | 'kick' | 'engineStart' | 'thud' | 'whistle';

/** One-off sounds for everything newer than the street itself, each in public/sounds/<name>.wav. */
export type Cue = 'coin' | 'level-up' | 'quest' | 'toast' | 'phone' | 'message' | 'tap' | 'error' | 'whoosh' | 'pop' | 'tick' |
  'bat-hit' | 'bat-miss' | 'wicket' | 'cheer' | 'groan' | 'bounce' | 'applause' | 'kite-cut' | 'thunder' | 'rocket' | 'burst' |
  'sparkler' | 'dhol' | 'bell' | 'metro-chime' | 'metro' | 'crunch' | 'slurp' | 'sizzle' | 'pour' | 'splash' | 'shutter' | 'skid' |
  'crash' | 'cone' | 'wings' | 'bark' | 'moo' | 'grunt' | 'meow' | 'purr' | 'clank' | 'stamp' | 'plane' | 'scrub' | 'shower' | 'spray' | 'hum' | 'creak';

/** Background beds that fade in and out. */
export type Bed = 'rain' | 'wind' | 'crowd' | 'night' | 'traffic' | 'bonfire' | 'bazaar' | 'birds' | 'generator' | 'cabin';

export class AudioEngine {
  private readonly cues = new Map<Cue, Howl>();
  private readonly beds = new Map<Bed, { howl: Howl; volume: number }>();

  private readonly alarm = sound('alarm', 0.042, true);
  private readonly scooterHorn = sound('honk', 0.12);
  private readonly honk = sound('honk', 0.035);
  private readonly effects: Record<EffectName, Howl> = {
    doorOpen: sound('door-open', 0.053),
    doorClose: sound('door-close', 0.053),
    switch: sound('switch', 0.048),
    wake: sound('wake', 0.053),
    snooze: sound('snooze', 0.049),
    cash: sound('cash', 0.04),
    kick: sound('kick', 0.09),
    engineStart: sound('engine-start', 0.18),
    thud: sound('thud', 0.09),
    whistle: sound('whistle', 0.05),
  };
  private readonly steps: Record<ZoneId, Howl> = {
    room: sound('step-room', 0.031),
    corridor: sound('step-corridor', 0.041),
    street: sound('step-street', 0.031),
    office: sound('step-office', 0.03),
  };
  private readonly loops: Record<LoopName, { howl: Howl; volume: number; started: boolean }> = {
    fan: { howl: sound('fan', 0, true), volume: 0, started: false },
    purifier: { howl: sound('purifier', 0, true), volume: 0, started: false },
    engine: { howl: sound('engine', 0, true), volume: 0, started: false },
    cooking: { howl: sound('cooking', 0, true), volume: 0, started: false },
    typing: { howl: sound('typing', 0, true), volume: 0, started: false },
  };
  private stepFlip = false;

  /** Browsers block sound until the first click or key press; howler then unlocks itself. */
  isUnlocked(): boolean {
    return Howler.ctx?.state === 'running';
  }

  setMuted(muted: boolean): void {
    Howler.mute(muted);
  }

  setAlarmRinging(active: boolean): void {
    if (!active) this.alarm.stop();
    else if (!this.alarm.playing()) this.alarm.play();
  }

  /** Fades a background loop to a volume; 0 silences it. */
  setLoop(name: LoopName, volume: number): void {
    const loop = this.loops[name];
    if (volume === loop.volume) return;
    loop.volume = volume;
    if (!loop.started) loop.howl.play();
    loop.started = true;
    loop.howl.fade(loop.howl.volume(), volume, 300);
  }

  /** `pitch` and `loud` are the voice of the engine against the old scooter’s. A motor that runs on a battery only sings. */
  runEngine(speed: number, throttle: boolean, { pitch = 1, loud = 1 } = {}): void {
    this.setLoop('engine', (throttle ? 0.16 : 0.10) * loud);
    const rate = Math.round((0.96 + speed + (throttle ? 0.12 : 0)) * pitch * 40) / 40;
    const engine = this.loops.engine.howl;
    // While sound is locked howler queues every call, and a long enough queue overflows the stack.
    if (this.isUnlocked() && engine.rate() !== rate) engine.rate(rate);
  }

  playFootstep(zone: ZoneId): void {
    this.stepFlip = !this.stepFlip;
    this.steps[zone].rate(this.stepFlip ? 1.08 : 0.94);
    this.steps[zone].play();
  }

  play(name: EffectName): void {
    this.effects[name].play();
  }

  /** Loaded the first time it is heard. */
  cue(name: Cue, { volume = 0.12, rate = 1 }: { volume?: number; rate?: number } = {}): void {
    if (!this.isUnlocked()) return;
    let howl = this.cues.get(name);
    if (!howl) this.cues.set(name, howl = sound(name, volume));
    const id = howl.play();
    howl.volume(volume, id);
    howl.rate(rate, id);
  }

  /** Fades a background bed to a volume; 0 silences it. Cheap to call every frame. */
  bed(name: Bed, volume: number): void {
    let bed = this.beds.get(name);
    if (!bed) {
      if (!volume || !this.isUnlocked()) return;
      this.beds.set(name, bed = { howl: sound('bed-' + name, 0, true), volume: 0 });
      bed.howl.play();
    }
    if (Math.abs(volume - bed.volume) < 0.004 && (volume > 0 || bed.volume === 0)) return;
    bed.volume = volume;
    bed.howl.fade(bed.howl.volume(), volume, 700);
  }

  /** Silences the street while something else has his attention. Whoever is back afterwards sets it again. */
  quiet(): void {
    for (const name of Object.keys(this.loops) as LoopName[]) this.setLoop(name, 0);
    for (const name of this.beds.keys()) this.bed(name, 0);
  }

  beep(rate = 1.45): void {
    this.scooterHorn.rate(rate, this.scooterHorn.play());
  }

  playHonk(rate = 1, volume = 0.035): void {
    // Not triggered by the player, so honks would otherwise queue up until sound is unlocked.
    if (!this.isUnlocked()) return;
    const id = this.honk.play();
    this.honk.rate(rate, id);
    this.honk.volume(volume, id);
  }

  dispose(): void {
    const loops = Object.values(this.loops).map((loop) => loop.howl);
    for (const howl of [this.alarm, this.honk, this.scooterHorn, ...Object.values(this.effects), ...Object.values(this.steps), ...loops,
      ...this.cues.values(), ...[...this.beds.values()].map(({ howl }) => howl)]) {
      howl.unload();
    }
  }
}
