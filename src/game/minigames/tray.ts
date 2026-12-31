import type Phaser from 'phaser';
import { AIRPORT_ATLAS, airportSprites } from '../art/airport.ts';
import { BLEED, checkpoint, TABLE, TRAYS, traySprites, type TrayId } from '../art/airport/security.ts';
import { pocketSprites, thingSprites } from '../art/airport/things.ts';
import { registerAtlas } from '../art/landmarks/atlas.ts';
import type { Tone } from '../bridge.ts';
import { registerSprite } from '../textures.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { calmOf, handfuls, minutesOf, nameOfThing, staysBehind, trayFor } from './tray/rules.ts';
import { Trousers } from './tray/trousers.ts';

type Image = Phaser.GameObjects.Image;

const PATIENCE = 34;
const PER_THING = 2;
const BY_HAND = 18;
const HAND = { x: 134, y: 216 } as const;
/** How many things fill a round of trays. */
const FULL = 5;
/** What comes out at the other side and wants to be caught, in this order. */
const BACK = ['phone', 'belt', 'shoes', 'keys'] as const;
const CATCH = { x: 210, speed: 150, wide: 34, apart: 1.25 } as const;

const WRONG: Record<TrayId, string> = {
  battery: 'Batteries lie alone, sir. They have had enough excitement.', rest: 'That has no battery, and it may fly. Do not make it harder than it is.', bin: 'That one stays with me, sir. Tray three.',
};
const RIGHT = ['Next.', 'Good. Next.', 'Deeper pockets, sir?', 'And the other pocket.', 'You are quicker than the last one. The last one cried.'];
const FALLEN = ['The whole queue now knows my hearts.', 'Again. A lady lends me her opinion.', 'At this point they are more of a carpet.'];

/** Everything out of his pockets into three trays, with one hand for his trousers. */
export class TrayGame extends Minigame {
  private hands: string[] = [];
  private held: Image | null = null;
  private trays: Image[] = [];
  private inside: Image[] = [];
  private trousers!: Trousers;
  private queue: Image[] = [];
  private rolling: Array<{ id: string; image: Image }> = [];
  private phase: 'sort' | 'wait' | 'catch' | 'end' = 'sort';
  private left = 0;
  private all = 0;
  private wrong = 0;
  private missed = 0;
  private count = 0;
  private said = '';
  private shown = '';
  private next = 0;
  private back: string[] = [];

  constructor() {
    super('tray');
  }

  private get things(): string[] { return this.options.things as string[]; }
  private get hurry(): number { return this.options.hurry ? 1.25 : 1; }

  protected begin(): void {
    const hands = handfuls([...this.things, ...this.options.worn as string[]].filter(id => id in thingSprites), this.state.day);
    const all = PATIENCE + hands.length * PER_THING;
    Object.assign(this, { hands, held: null, trays: [], inside: [], queue: [], rolling: [], phase: 'sort', left: all, all, wrong: 0, missed: 0, count: 0, said: 'Everything out of the pockets. Everything means everything.', shown: '', next: 0, back: [...BACK] });
    this.paint();
    this.press('ONE A LEFT', () => this.toss('battery'));
    this.press('TWO S W UP DOWN', () => this.toss('rest'));
    this.press('THREE D RIGHT', () => this.toss('bin'));
    this.press('SPACE', () => this.hitch());
    this.press('E ENTER', () => this.grab());
    this.input.on('pointerdown', ({ worldX, worldY }: Phaser.Input.Pointer) => this.click(worldX, worldY));
    this.take();
  }

  protected override score(): number { return this.phase === 'end' ? calmOf(this.result) : 0; }
  /** Whoever walks off is searched by hand, which takes longer and finds the same things. */
  protected override finish(result: MinigameResult): void {
    const gone = Object.fromEntries(staysBehind(this.things).map(id => [`gone:${id}`, 1]));
    super.finish({ ...result, extra: { minutes: result.finished ? minutesOf(this.result) : BY_HAND, ...gone } });
  }
  private get result(): { wrong: number; falls: number; missed: number; late: boolean } {
    return { wrong: this.wrong, falls: this.trousers.falls, missed: this.missed, late: this.left <= 0 };
  }

  private paint(): void {
    const camera = this.cameras.main;
    camera.setBackgroundColor(0xc5cbca).setRoundPixels(true);
    camera.setZoom(Math.max(1, Math.floor(Math.min(this.scale.width / TABLE.w, this.scale.height / TABLE.h)))).centerOn(TABLE.w / 2, TABLE.h / 2);
    registerSprite(this, 'tray-room', checkpoint);
    registerSprite(this, 'tray-trays', traySprites);
    registerAtlas(this, AIRPORT_ATLAS, airportSprites());
    for (const [id, sprite] of Object.entries({ ...thingSprites, ...pocketSprites })) registerSprite(this, 'thing-' + id, sprite);
    this.add.image(-BLEED, -BLEED, 'tray-room').setOrigin(0);
    this.add.image(316, 92, AIRPORT_ATLAS, 'gloves:0').setOrigin(0.5, 1).setScale(3).setDepth(1).setCrop(0, 0, 16, 20);
    this.queue = Array.from({ length: 5 }, (_, i) => this.add.image(286 + i * 30, 262 + (i % 2) * 6, AIRPORT_ATLAS, `crowd${(i * 3 + this.state.day) % 16}:3`).setOrigin(0.5, 1).setScale(3).setDepth(18 + i % 2));
    this.trousers = new Trousers(this, this.state.outfit, 76, 252);
    this.newTrays();
  }

  private newTrays(): void {
    this.trays = TABLE.slots.map((x, i) => {
      const image = this.add.image(x, TABLE.tray.y + 90, 'tray-trays', i).setDepth(4).setAlpha(0);
      this.tweens.add({ targets: image, y: TABLE.tray.y, alpha: 1, duration: 260, delay: i * 60, ease: 'Quad.easeOut' });
      return image;
    });
  }

  // --- Out of the pockets ---

  private take(): void {
    const id = this.hands[0];
    if (!id) return this.through();
    this.held = this.add.image(HAND.x, HAND.y + 40, 'thing-' + id).setDepth(26);
    this.tweens.add({ targets: this.held, y: HAND.y, duration: 130, ease: 'Back.easeOut' });
    this.tell();
  }

  private toss(tray: TrayId): void {
    const { held, hands: [id] } = this;
    if (this.phase !== 'sort' || !held || this.trousers.embarrassed) return;
    this.held = null;
    const slot = TRAYS.indexOf(tray);
    const right = trayFor(id) === tray;
    this.audio.cue('whoosh', { volume: 0.05, rate: 1.3 });
    this.tweens.add({ targets: held, x: TABLE.slots[slot] + (this.count % 3 - 1) * 18, duration: 210 });
    this.tweens.add({ targets: held, y: TABLE.tray.y - 8 + this.count % 2 * 8, angle: (this.count % 5 - 2) * 12, duration: 210, ease: 'Back.easeIn', onComplete: () => right ? this.lands(id, held) : this.bounces(tray, held) });
  }

  private lands(id: string, image: Image): void {
    this.audio.cue('clank', { volume: 0.05, rate: 0.9 + this.count % 3 * 0.15 });
    this.inside.push(image.setDepth(5));
    this.hands.shift();
    this.count++;
    this.said = `“${RIGHT[this.count % RIGHT.length]}”`;
    if (id === 'belt') {
      this.trousers.free();
      this.said = 'That was the belt. Space: hold the trousers up, again and again.';
    }
    if (this.inside.length >= FULL || !this.hands.length) this.send();
    else this.take();
  }

  private bounces(tray: TrayId, image: Image): void {
    const [id] = this.hands;
    this.wrong++;
    this.said = `“${WRONG[trayFor(id) === 'bin' ? 'bin' : tray === 'battery' ? 'rest' : trayFor(id)]}”`;
    this.audio.cue('error', { volume: 0.07 });
    this.cameras.main.shake(110, 0.004);
    this.tweens.add({ targets: image, x: HAND.x, y: HAND.y, angle: 0, duration: 240, onComplete: () => { this.held = image; } });
    this.tell('Beep', 'bad');
  }

  /** Off into the dark, all three, and there are always three more. */
  private send(): void {
    this.phase = 'wait';
    const gone = [...this.trays, ...this.inside];
    this.inside = [];
    this.tweens.add({ targets: gone, x: 210, y: 78, scale: 0.4, alpha: 0, duration: 420, delay: 90, ease: 'Quad.easeIn', onComplete: () => {
      for (const image of gone) image.destroy();
      if (this.phase === 'end') return;
      this.phase = 'sort';
      if (this.hands.length) this.newTrays();
      this.take();
    } });
    this.tell();
  }

  // --- And back into them ---

  private through(): void {
    this.phase = 'catch';
    this.reach();
    this.next = 0.6;
    this.audio.cue('metro-chime', { volume: 0.05 });
    this.said = 'Nothing beeps. Now E, when my things pass in front of me, before somebody else needs a phone.';
    this.tell('Through', 'good');
  }

  /** How far his arms go. */
  private reach(): void {
    const { x, wide } = CATCH;
    const [top, bottom] = [TABLE.belt + 4, TABLE.belt + TABLE.deep - 4];
    const lines = this.add.graphics().setDepth(5).fillStyle(0xf0c04a);
    for (const side of [-1, 1]) for (const y of [top, bottom - 12]) lines.fillRect(x + side * wide - 1, y, 2, 12);
    for (const side of [-1, 1]) for (const y of [top, bottom - 2]) lines.fillRect(x + side * wide - (side > 0 ? 10 : 0), y, 10, 2);
  }

  private grab(): void {
    if (this.phase !== 'catch') return;
    const found = this.rolling.find(({ image }) => Math.abs(image.x - CATCH.x) < CATCH.wide);
    if (!found) {
      this.said = 'I have taken hold of a stranger’s sandwich.';
      this.audio.cue('error', { volume: 0.04 });
      return this.tell();
    }
    this.rolling.splice(this.rolling.indexOf(found), 1);
    if (found.id === 'belt') this.trousers.fasten();
    this.said = `${nameOfThing(found.id)}. Mine.${found.id === 'belt' ? ' We will not be separated again.' : ''}`;
    this.audio.cue('pop', { volume: 0.07 });
    this.tweens.add({ targets: found.image, x: HAND.x, y: HAND.y, alpha: 0, duration: 260, onComplete: () => found.image.destroy() });
    this.tell();
    if (!this.back.length && !this.rolling.length) this.dress();
  }

  private roll(dt: number): void {
    this.next -= dt;
    if (this.next <= 0 && this.back.length) {
      const id = this.back.shift()!;
      this.rolling.push({ id, image: this.add.image(-20, TABLE.tray.y, 'thing-' + id).setDepth(6) });
      this.next = CATCH.apart;
    }
    for (const one of [...this.rolling]) {
      one.image.x += CATCH.speed * dt * this.hurry;
      if (one.image.x < TABLE.w + 24) continue;
      this.missed++;
      this.said = `${nameOfThing(one.id)}: gone past. It comes round again, with a man running after it.`;
      one.image.x = -60;
      this.tell();
    }
  }

  private dress(): void {
    if (this.phase === 'end') return;
    this.phase = 'end';
    const score = this.score();
    this.tell(score >= 80 ? 'Like a pilot' : 'Dressed again', score >= 50 ? 'good' : 'info');
    this.time.delayedCall(900, () => this.finish({ finished: true, won: score >= 60, score }));
  }

  // --- In between ---

  private hitch(): void {
    if (this.trousers.hitch()) this.audio.cue('grunt', { volume: 0.03, rate: 1.3 });
  }

  private click(x: number, y: number): void {
    if (this.phase === 'catch') return this.grab();
    if (x < 120 && y > 190) return this.hitch();
    const slot = TABLE.slots.findIndex(at => Math.abs(at - x) < TABLE.tray.w / 2);
    if (slot >= 0) this.toss(TRAYS[slot]);
  }

  update(_: number, ms: number): void {
    const dt = Math.min(0.05, ms / 1000);
    if (this.phase === 'end') return;
    this.left -= dt * this.hurry;
    if (this.trousers.update(dt, this.hurry)) {
      this.said = FALLEN[Math.min(FALLEN.length, this.trousers.falls) - 1];
      this.audio.cue('cheer', { volume: 0.06 });
      this.tell('Oh', 'bad');
    }
    if (this.phase === 'catch') this.roll(dt);
    this.queue.forEach((one, i) => one.setY(262 + (i % 2) * 6 + Math.sin(this.time.now / (this.left < 12 ? 90 : 240) + i * 2) * (this.left < 12 ? 2.5 : 1.2)));
    if (this.left <= 0) return this.dress();
    this.tell();
  }

  private tell(shout?: string, tone: Tone = 'info'): void {
    const { left, all, trousers, hands: [id], phase } = this;
    const meters = [{ label: 'Patience of the queue', value: Math.max(0, left / all), tone: (left < 12 ? 'bad' : 'good') as Tone }, ...(trousers.isLoose ? [{ label: 'Trousers · Space', value: trousers.level, tone: (trousers.level < 0.4 ? 'bad' : 'good') as Tone }] : [])];
    const stats = phase === 'sort' || phase === 'wait' ? [['In your hand', id ? nameOfThing(id) : 'Nothing'] as const, ['Still to come', String(Math.max(0, this.hands.length - 1))] as const] : [['Still in there', String(this.back.length + this.rolling.length)] as const];
    const key = JSON.stringify([stats, this.said, shout, Math.round(left / all * 40), Math.round(trousers.level * 20), trousers.isLoose]);
    if (key === this.shown) return;
    this.shown = key;
    this.hud({ title: 'Security', stats, hint: `${this.said}${phase === 'sort' && this.count < 2 ? ' · 1, 2, 3 or arrows: into which tray' : ''}`, meters, shout, tone });
  }
}
