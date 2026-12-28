import { Howl, Howler } from 'howler';
import type { ZoneId } from './types.ts';

Howler.autoSuspend = false; // keeps isUnlocked() true once sound is unlocked

function sound(name: string, volume: number, loop = false): Howl {
  return new Howl({ src: [`sounds/${name}.wav`], volume, loop });
}

type LoopName = 'fan' | 'purifier' | 'engine' | 'cooking' | 'typing';
type EffectName = 'switch' | 'wake' | 'snooze' | 'cash' | 'doorOpen' | 'doorClose' | 'kick' | 'engineStart' | 'thud' | 'whistle';

export class AudioEngine {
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

  runEngine(speed: number, throttle: boolean): void {
    this.setLoop('engine', throttle ? 0.16 : 0.10);
    const rate = Math.round((0.96 + speed + (throttle ? 0.12 : 0)) * 40) / 40;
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

  beep(): void {
    this.scooterHorn.rate(1.45);
    this.scooterHorn.play();
  }

  playHonk(): void {
    // Not triggered by the player, so honks would otherwise queue up until sound is unlocked.
    if (this.isUnlocked()) this.honk.play();
  }

  dispose(): void {
    const loops = Object.values(this.loops).map((loop) => loop.howl);
    for (const howl of [this.alarm, this.honk, this.scooterHorn, ...Object.values(this.effects), ...Object.values(this.steps), ...loops]) {
      howl.unload();
    }
  }
}
