import type Phaser from 'phaser';
import { coin, drums, tin } from '../../../art/trips/drums.ts';
import { registerSprite } from '../../../textures.ts';
import { BEAT, Song, type Hand } from '../rules/song.ts';
import { FRONT, type Act, type ActStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
/** Pixels a note travels each second, on its way to the drum. */
const SPEED = 92;
const HAND = { left: { dx: -34, color: 0xf0c04a, rate: 0.8 }, right: { dx: 34, color: 0x5fd0c0, rate: 1.35 } } as const;
/** Kabir’s tune, in half tones above the first note. Two for every bar and a bit. */
const TUNE = [0, 3, 5, 7, 5, 3, 7, 10, 8, 7, 5, 3, 5, 2, 0, 0] as const;
const CROWD = ['student', 'coder', 'salwarPink', 'clerk', 'sardar', 'girl', 'sareeCardigan', 'visitor', 'joggerWoman', 'uncleSweater'] as const;
const PRAISE = ['Who is the new one?', 'My train can wait.', 'Louder!', 'Do you two do weddings?'];

/** Kabir, a lute, and half a minute in which nobody walks past. */
export class Busk implements Act {
  private readonly song = new Song();
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly pad: Image;
  private readonly crowd: Image[];
  private readonly kabir: Image;
  private readonly me: Image;
  private readonly tin: Image;
  private readonly line: number;
  private struck = 0;
  private played = -1;
  private stayed = 0;

  constructor(private readonly stage: ActStage) {
    const { scene, w, h } = stage;
    this.line = h - 106;
    stage.scenery({ x: 690 - w / 4, y: 194 - (h - 104) / 2, scale: 2, without: ['amp', 'bin'] });
    for (const [key, sprite] of Object.entries({ drums, tin, coin })) registerSprite(scene, 'outing-' + key, sprite);
    this.kabir = stage.image('trips-cp', w / 2 - 108, h - 78, 20, 'busker:0').setScale(2);
    this.me = stage.me(w / 2 + 104, h - 78, 20).setScale(2);
    this.tin = scene.add.image(w / 2 - 148, h - 52, 'outing-tin').setOrigin(0.5, 1).setDepth(30);
    this.crowd = CROWD.map((look, i) => stage.person(look, i % 2 ? w + 40 : -40, h - 104 - (i * 5) % 9, 8 + i / 100).setScale(2).setTint(0xd8d4e0));
    this.pen = scene.add.graphics().setDepth(FRONT);
    this.pad = scene.add.image(w / 2, h - 28, 'outing-drums', 0).setOrigin(0.5, 1).setDepth(FRONT + 1);
    stage.press('A LEFT', () => this.strike('left'));
    stage.press('D RIGHT', () => this.strike('right'));
    stage.audio.bed('crowd', 0.05);
    stage.say('Two bars you only listen. No. One bar. Go.', w / 2 - 108, h - 132, 2.6);
  }

  private strike(hand: Hand): void {
    const { stage } = this;
    const hit = this.song.strike(hand);
    this.struck = 0.11;
    this.pad.setFrame(hand === 'left' ? 1 : 2);
    stage.audio.cue(hand === 'left' ? 'dhol' : 'tap', { volume: hit ? 0.2 : 0.08, rate: HAND[hand].rate });
    if (!hit) return;
    stage.shout(hit === 'good' ? 'Yes' : 'Nearly', hit === 'good' ? 'gold' : 'good');
    if (this.song.streak % 8 === 0) this.toss();
  }

  /** A coin crosses the whole pavement, and goes in. */
  private toss(): void {
    const { stage, tin: into } = this;
    const flying = stage.scene.add.image(stage.w / 2 + 40, stage.h - 150, 'outing-coin').setDepth(FRONT + 3).setScale(2);
    stage.scene.tweens.chain({ targets: flying, tweens: [{ x: into.x + 60, y: 70, duration: 260, ease: 'Quad.easeOut' }, { x: into.x, y: into.y - 14, duration: 260, ease: 'Quad.easeIn', onComplete: () => { stage.audio.cue('coin'); flying.destroy(); } }] });
    stage.say(PRAISE[(this.song.streak / 8 - 1) % PRAISE.length], stage.w / 2 + 40, stage.h - 158, 1.8);
  }

  update(dt: number): void {
    const { song, stage } = this;
    if (!song.over) {
      if (song.step(dt)) stage.audio.cue('bounce', { volume: 0.04 });
      if (song.over) stage.end({ quality: song.quality, score: Math.round(song.quality * 100), words: song.quality > 0.8 ? 'They want another one' : song.quality > 0.45 ? 'A decent hat' : 'Thank you, thank you' });
    }
    this.tune();
    this.stand(dt);
    this.struck -= dt;
    if (this.struck <= 0) this.pad.setFrame(0);
    this.notes();
  }

  private tune(): void {
    const half = Math.floor(this.song.now / BEAT);
    if (half === this.played || this.song.over) return;
    this.played = half;
    this.stage.audio.cue('bell', { volume: half % 4 ? 0.035 : 0.055, rate: 1.1 * 2 ** (TUNE[half % TUNE.length] / 12) });
    this.kabir.setFrame(`busker:${half % 2}`);
    this.me.setY(this.stage.h - 78 + half % 2 * 2);
  }

  /** People stop when it is good, and remember an appointment when it is not. */
  private stand(dt: number): void {
    const { stage, song, crowd } = this;
    const wanted = Math.min(crowd.length, 1 + Math.floor(song.streak / 3.5));
    this.stayed += (wanted - this.stayed) * Math.min(1, dt * 1.6);
    for (const [i, image] of crowd.entries()) {
      const home = stage.w / 2 + (i % 2 ? 1 : -1) * (72 + i * 11);
      const to = i < Math.round(this.stayed) ? home : i % 2 ? stage.w + 40 : -40;
      const walking = Math.abs(to - image.x) > 2;
      image.x += Math.sign(to - image.x) * Math.min(Math.abs(to - image.x), 130 * dt);
      image.setFrame(`${image.name}:${walking ? (to < image.x ? 6 : 9) + 1 + Math.floor(stage.clock * 8) % 2 : song.streak > 11 ? [0, 14][Math.floor(song.now / BEAT + i) % 2] : 0}`);
    }
  }

  private notes(): void {
    const { pen, song, stage: { w }, line } = this;
    pen.clear().fillStyle(0x1a1430, 0.62).fillRect(w / 2 - 62, 40, 124, line - 24);
    for (const hand of ['left', 'right'] as const) {
      pen.fillStyle(HAND[hand].color, 0.16).fillRect(w / 2 + HAND[hand].dx - 14, 40, 28, line - 40);
      pen.lineStyle(2, HAND[hand].color, 0.95).strokeCircle(w / 2 + HAND[hand].dx, line, 11);
    }
    for (const { at, hand, hit } of song.notes) {
      const y = line - (at - song.now) * SPEED;
      if (y < 44 || (hit && hit !== 'miss') || y > line + 26) continue;
      pen.fillStyle(0x1d1719, 1).fillCircle(w / 2 + HAND[hand].dx, y, 9).fillStyle(hit === 'miss' ? 0x6a6470 : HAND[hand].color, 1).fillCircle(w / 2 + HAND[hand].dx, y, 7).fillStyle(0xffffff, 0.6).fillCircle(w / 2 + HAND[hand].dx - 2, y - 2, 2);
    }
  }

  view(): ReturnType<Act['view']> {
    const { streak, quality } = this.song;
    return { title: 'Kabir and his drummer', stats: [['In a row', String(streak)], ['Together', `${Math.round(quality * 100)}%`]], hint: 'Left: the low drum · Right: the high one · Strike when it reaches the ring' };
  }
}
