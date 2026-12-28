import { Howl, Howler } from 'howler';
import type { ZoneId } from './types.ts';

Howler.autoSuspend = false; // keeps isUnlocked() true once sound is unlocked

const FAN_VOLUME_IN_ROOM = 0.031;
const FAN_VOLUME_OUTSIDE = 0.008;

function sound(name: string, volume: number, loop = false): Howl {
  return new Howl({ src: [`sounds/${name}.wav`], volume, loop });
}

export class AudioEngine {
  private readonly sounds = {
    alarm: sound('alarm', 0.042, true),
    fan: sound('fan', 0, true),
    doorOpen: sound('door-open', 0.053),
    doorClose: sound('door-close', 0.053),
    switch: sound('switch', 0.048),
    wake: sound('wake', 0.053),
    snooze: sound('snooze', 0.049),
    honk: sound('honk', 0.035),
    room: sound('step-room', 0.031),
    corridor: sound('step-corridor', 0.041),
    gully: sound('step-gully', 0.031),
  };
  private stepFlip = false;
  private fanStarted = false;
  private fanTarget = 0;

  /** Browsers block sound until the first click or key press; howler then unlocks itself. */
  isUnlocked(): boolean {
    return Howler.ctx?.state === 'running';
  }

  setMuted(muted: boolean): void {
    Howler.mute(muted);
  }

  setAlarmRinging(active: boolean): void {
    const { alarm } = this.sounds;
    if (!active) alarm.stop();
    else if (!alarm.playing()) alarm.play();
  }

  setFanAmbience(active: boolean, inRoom: boolean): void {
    const { fan } = this.sounds;
    const target = !active ? 0 : inRoom ? FAN_VOLUME_IN_ROOM : FAN_VOLUME_OUTSIDE;
    if (target === this.fanTarget) return;
    this.fanTarget = target;
    if (!this.fanStarted) fan.play();
    this.fanStarted = true;
    fan.fade(fan.volume(), target, 400);
  }

  playFootstep(zone: ZoneId): void {
    this.stepFlip = !this.stepFlip;
    this.sounds[zone].rate(this.stepFlip ? 1.08 : 0.94);
    this.sounds[zone].play();
  }

  playDoor(open: boolean): void {
    (open ? this.sounds.doorOpen : this.sounds.doorClose).play();
  }

  playSwitch(): void {
    this.sounds.switch.play();
  }

  playWakeChime(): void {
    this.sounds.wake.play();
  }

  playSnooze(): void {
    this.sounds.snooze.play();
  }

  playDistantHonk(): void {
    // Not triggered by the player, so honks would otherwise queue up until sound is unlocked.
    if (this.isUnlocked()) this.sounds.honk.play();
  }

  dispose(): void {
    for (const howl of Object.values(this.sounds)) howl.unload();
  }
}
