import { instruments, PAN, type Instrument } from './instruments.ts';
import { STATIONS, type Mood, type Note, type Song, type StationId } from './stations.ts';
import { RATE } from './synth.ts';

/** How far ahead notes are handed to the browser, which slows timers down in a hidden window. */
const AHEAD_S = 1.4;
const KEPT_NOTES = 140;
const LEVEL = 0.22;

/** Plays one station at a time, writing each song bar by bar as it goes. */
export class MusicPlayer {
  private readonly context: AudioContext;
  private readonly volume: GainNode;
  private readonly hall: ConvolverNode;
  private readonly notes = new Map<string, AudioBuffer>();
  private channel: GainNode | null = null;
  private station: StationId | null = null;
  private song: Song | null = null;
  private bar = 0;
  private barAt = 0;
  private readonly timer: ReturnType<typeof setInterval>;
  /** Asked for whenever a new song begins. */
  private readonly mood: () => Mood;
  onSong: ((title: string) => void) | null = null;

  constructor(context: AudioContext, mood: () => Mood) {
    this.context = context;
    this.mood = mood;
    this.volume = context.createGain();
    this.volume.gain.value = 0;
    this.volume.connect(context.destination);
    this.hall = context.createConvolver();
    this.hall.buffer = this.echo(1.5);
    const wet = context.createGain();
    wet.gain.value = 0.2;
    this.hall.connect(wet).connect(this.volume);
    this.timer = setInterval(() => this.write(), 200);
  }

  get playing(): string | null {
    return this.song?.title ?? null;
  }

  setVolume(volume: number, seconds = 0.6): void {
    this.volume.gain.setTargetAtTime(volume * LEVEL, this.context.currentTime, seconds / 3);
  }

  tune(station: StationId | null): void {
    if (station === this.station) return;
    this.station = station;
    this.skip();
  }

  /** Moves on to another song, for example when the hour's raga has changed. */
  skip(): void {
    this.song = null;
    this.barAt = 0;
    this.dropChannel();
  }

  destroy(): void {
    clearInterval(this.timer);
    this.dropChannel();
    this.volume.disconnect();
    this.hall.disconnect();
  }

  private dropChannel(): void {
    const old = this.channel;
    this.channel = null;
    if (!old) return;
    old.gain.setTargetAtTime(0, this.context.currentTime, 0.12);
    setTimeout(() => old.disconnect(), 900);
  }

  private write(): void {
    if (!this.station || this.context.state !== 'running') return;
    const now = this.context.currentTime;
    if (!this.song || this.bar >= this.song.bars) this.startSong(now);
    // After a long sleep, pick the tune up from here instead of rushing through what was missed.
    if (this.barAt < now - 0.5) this.barAt = now + 0.1;
    while (this.song && this.bar < this.song.bars && this.barAt < now + AHEAD_S) this.writeBar(this.song);
  }

  private startSong(now: number): void {
    this.song = STATIONS[this.station!].compose(this.mood(), Math.random);
    this.bar = 0;
    this.barAt = Math.max(this.barAt + 0.8, now + 0.15);
    if (!this.channel) {
      this.channel = this.context.createGain();
      this.channel.connect(this.volume);
      this.channel.connect(this.hall);
    }
    this.onSong?.(this.song.title);
  }

  private writeBar(song: Song): void {
    const beat = 60 / song.beatsPerMinute;
    for (const note of song.bar(this.bar)) this.play(note, song.sa, beat);
    this.bar++;
    this.barAt += beat * song.beatsPerBar;
  }

  private play({ at, instrument, pitch, beats, gain }: Note, sa: number, beat: number): void {
    const { context } = this;
    const source = context.createBufferSource();
    source.buffer = this.render(instrument, sa * 2 ** (pitch / 12), beats * beat);
    const loud = context.createGain();
    // Nobody plays two notes equally hard or exactly on time.
    loud.gain.value = gain * (0.9 + Math.random() * 0.2);
    const pan = context.createStereoPanner();
    pan.pan.value = PAN[instrument] ?? 0;
    source.connect(loud).connect(pan).connect(this.channel!);
    source.start(Math.max(context.currentTime, this.barAt + at * beat + Math.random() * 0.008));
  }

  private render(instrument: Instrument, hz: number, seconds: number): AudioBuffer {
    const length = Math.max(0.1, Math.round(seconds * 8) / 8);
    const key = `${instrument} ${Math.round(hz)} ${length}`;
    let buffer = this.notes.get(key);
    if (!buffer) buffer = this.buffer(instruments[instrument](hz, length));
    // Written again at the end, so the front of the map is what has not been heard for longest.
    this.notes.delete(key);
    this.notes.set(key, buffer);
    if (this.notes.size > KEPT_NOTES) this.notes.delete(this.notes.keys().next().value!);
    return buffer;
  }

  /** A room made of fading noise. Convolvers insist on the sample rate of the device. */
  private echo(seconds: number): AudioBuffer {
    const { sampleRate } = this.context;
    const buffer = this.context.createBuffer(1, Math.round(seconds * sampleRate), sampleRate);
    buffer.getChannelData(0).forEach((_, i, data) => { data[i] = (Math.random() * 2 - 1) * Math.exp(-4.2 * i / sampleRate); });
    return buffer;
  }

  private buffer(sound: Float32Array): AudioBuffer {
    const buffer = this.context.createBuffer(1, sound.length, RATE);
    buffer.getChannelData(0).set(sound);
    return buffer;
  }
}
