import type { ZoneId } from './types.ts';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private alarmTimer: number | null = null;
  private fanGain: GainNode | null = null;
  private fanSource: AudioBufferSourceNode | null = null;
  private alarmDesired = false;
  private fanDesired = false;
  private fanInRoom = true;
  private stepFlip = false;

  unlock(): boolean {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return false;
      this.ctx = new AudioCtor();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.syncAlarmLoop();
    this.syncFanAmbience();
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  isUnlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncAlarmLoop();
    this.syncFanAmbience();
  }

  setAlarmRinging(active: boolean): void {
    this.alarmDesired = active;
    this.syncAlarmLoop();
  }

  setFanAmbience(active: boolean, inRoom: boolean): void {
    this.fanDesired = active;
    this.fanInRoom = inRoom;
    this.syncFanAmbience();
  }

  playFootstep(zone: ZoneId): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const base = zone === 'room' ? 115 : zone === 'corridor' ? 92 : 145;
    const jitter = this.stepFlip ? 12 : -8;
    this.stepFlip = !this.stepFlip;

    osc.type = zone === 'gully' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(base + jitter, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.05);

    gain.gain.setValueAtTime(zone === 'corridor' ? 0.045 : 0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playDoor(open: boolean): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Latch click
    const click = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(open ? 320 : 210, now);
    click.frequency.exponentialRampToValueAtTime(90, now + 0.04);
    clickGain.gain.setValueAtTime(0.05, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    click.connect(clickGain);
    clickGain.connect(this.ctx.destination);
    click.start(now);
    click.stop(now + 0.06);

    // Subtle creak sweep
    const creak = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const creakGain = this.ctx.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(open ? 230 : 290, now + 0.03);
    creak.frequency.linearRampToValueAtTime(open ? 340 : 185, now + 0.24);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, now + 0.03);
    filter.Q.setValueAtTime(4, now + 0.03);
    creakGain.gain.setValueAtTime(0.001, now + 0.03);
    creakGain.gain.linearRampToValueAtTime(0.025, now + 0.08);
    creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    creak.connect(filter);
    filter.connect(creakGain);
    creakGain.connect(this.ctx.destination);
    creak.start(now + 0.03);
    creak.stop(now + 0.29);
  }

  playSwitch(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  playWakeChime(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(294, now + 0.18);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playSnooze(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.16);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playDistantHonk(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const bursts = [0, 0.22];
    for (const offset of bursts) {
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      oscA.type = 'sawtooth';
      oscB.type = 'sawtooth';
      oscA.frequency.setValueAtTime(392, now + offset);
      oscB.frequency.setValueAtTime(493, now + offset);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now + offset);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.018, now + offset + 0.02);
      gain.gain.setValueAtTime(0.016, now + offset + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      oscA.start(now + offset);
      oscB.start(now + offset);
      oscA.stop(now + offset + 0.18);
      oscB.stop(now + offset + 0.18);
    }
  }

  dispose(): void {
    if (this.alarmTimer !== null) {
      window.clearInterval(this.alarmTimer);
      this.alarmTimer = null;
    }
    this.stopFanNode();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private syncAlarmLoop(): void {
    const shouldRing = this.alarmDesired && !this.muted && this.ctx && this.ctx.state === 'running';
    if (shouldRing && this.alarmTimer === null) {
      this.playAlarmBurst();
      this.alarmTimer = window.setInterval(() => this.playAlarmBurst(), 1150);
    } else if (!shouldRing && this.alarmTimer !== null) {
      window.clearInterval(this.alarmTimer);
      this.alarmTimer = null;
    }
  }

  private playAlarmBurst(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const beeps = [0, 0.14, 0.28, 0.42];
    for (const offset of beeps) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(offset === 0.42 ? 1046 : 880, now + offset);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now + offset);
      gain.gain.setValueAtTime(0.032, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.095);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    }
  }

  private syncFanAmbience(): void {
    const active = this.fanDesired && !this.muted && Boolean(this.ctx && this.ctx.state === 'running');
    if (!active || !this.ctx) {
      if (this.fanGain && this.ctx) {
        this.fanGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      }
      return;
    }

    if (!this.fanSource) {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.4;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(190, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start();

      this.fanSource = source;
      this.fanGain = gain;
    }

    if (this.fanGain) {
      const target = this.fanInRoom ? 0.042 : 0.011;
      this.fanGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.18);
    }
  }

  private stopFanNode(): void {
    if (this.fanSource) {
      try {
        this.fanSource.stop();
      } catch {
        // already stopped
      }
      this.fanSource.disconnect();
      this.fanSource = null;
    }
    if (this.fanGain) {
      this.fanGain.disconnect();
      this.fanGain = null;
    }
  }
}
