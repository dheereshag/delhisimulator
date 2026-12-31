import type Phaser from 'phaser';
import { castKey } from '../../../art/gig/cast.ts';
import { GUESTS } from '../../../art/dating/little.ts';
import { Photo as Rules, type Mood } from '../rules/photo.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
/** Frames of somebody small: to the front, or anywhere else. */
const TURN: Readonly<Record<Mood, number>> = { ready: 0, blink: 3, away: 9, yawn: 6 };
const FACE = { ready: 'smile', blink: 'down', away: 'away', yawn: 'surprised' } as const;

/** The camera stands on a wall with a timer nobody understands. */
export class Photo implements Act {
  private readonly rules: Rules;
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly guests: Image[];

  constructor(private readonly stage: DateStage) {
    const { w, h, occasion, her } = stage;
    const guests = occasion === 'bride' ? GUESTS.slice(0, 4) : [];
    stage.sit(-10, 300);
    this.guests = guests.map((id, i) => stage.little(castKey(id), w / 2 + (i - 1.5) * 74, h - 36, 0).setScale(3));
    this.rules = new Rules(Math.random, guests.length + (her ? 2 : 1));
    this.pen = stage.pen(DEPTH.paper - 1);
    stage.press('E SPACE ENTER', () => this.shoot());
  }

  private get actors() { return [this.stage.him, ...(this.stage.her ? [this.stage.her] : [])]; }

  private shoot(): void {
    const { rules, stage } = this;
    const share = rules.shoot();
    if (share === null) return;
    stage.audio.cue('shutter', { volume: 0.14 });
    stage.scene.cameras.main.flash(180, 255, 250, 235);
    const closed = Math.round((1 - share) * rules.sitters.length);
    stage.shout(closed ? closed === 1 ? 'One was elsewhere' : `${closed} were elsewhere` : 'That is the one', closed ? 'info' : 'gold');
    if (rules.over || share === 1) stage.end({ quality: rules.quality, words: rules.quality === 1 ? 'That one goes on the wall' : 'It has character' });
  }

  update(dt: number): void {
    const { rules, stage, actors, guests } = this;
    rules.step(dt);
    rules.sitters.forEach(({ mood }, i) => {
      const actor = actors[i];
      if (!actor) return void guests[i - actors.length].setFrame(TURN[mood]);
      actor.face = FACE[mood];
      actor.toward = { yaw: mood === 'away' ? (i ? 0.8 : -0.8) : i ? -0.12 : 0.12, look: 0, nod: mood === 'yawn' ? -3 : 0 };
    });
    this.finder();
    if (rules.over) stage.end({ quality: rules.quality, words: rules.taken.length ? 'It has character' : 'The battery has gone' });
  }

  /** The corners of the picture, and a light for everybody in it. */
  private finder(): void {
    const { pen, rules, stage: { w, h } } = this;
    const [left, top, right, bottom] = [w / 2 - 150, 52, w / 2 + 150, h - 28];
    pen.clear().fillStyle(0xffffff, 0.9);
    for (const [x, y, dx, dy] of [[left, top, 1, 1], [right, top, -1, 1], [left, bottom, 1, -1], [right, bottom, -1, -1]]) pen.fillRect(Math.min(x, x + dx * 22), y, 22, 3).fillRect(x, Math.min(y, y + dy * 22), 3, 22);
    rules.sitters.forEach(({ mood }, i) => pen.fillStyle(0x1d1719).fillCircle(right - 12, top + 16 + i * 14, 6).fillStyle(mood === 'ready' ? 0x7fe08a : 0xd8503f).fillCircle(right - 12, top + 16 + i * 14, 4));
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return { title: 'Everybody look', stats: [['Pictures left', String(rules.left)], ['Looking', `${rules.ready} of ${rules.sitters.length}`]], hint: 'E when every light is green' };
  }
}
