import type Phaser from 'phaser';
import { COACH, HALF, paintCoach, paintLetters, paintRails, paintStrap, seats } from '../../art/trips/coach.ts';
import type { Neighbour } from '../../art/friends.ts';
import { POSE } from '../../art/landmarks/folk.ts';
import type { ActStage } from '../outing/stage.ts';

type Image = Phaser.GameObjects.Image;
const SITTERS = ['coder', 'sareeGreen', 'uncleSweater', 'clerk', 'salwarPink', 'sardarElder', 'visitor', 'hijab'] as const;
const STANDERS = ['kurta', 'student', 'sardar', 'joggerWoman', 'mason', 'visitorWoman', 'porter'] as const;
const SPOTS = [-150, 132, -104, 176, -188, 88, 60] as const;
const FEET = { sit: COACH.sitting * HALF - 2, stand: COACH.standing * HALF } as const;
/** The place by the door, which is always the one that gets free. */
const MINE = 3;

/** The coach and everybody in it. */
export class Inside {
  readonly me: Image;
  readonly friend: Image | null;
  private readonly sitters: (Image | null)[];
  private readonly standers: Image[];
  private readonly straps: Image[];
  private readonly letters: Image;
  private readonly seatAt: number[];
  private lady: Image | null = null;
  private words = '';

  constructor(private readonly stage: ActStage, crush: number, friend: Neighbour | '', seed: number) {
    const { scene, w, h } = stage;
    const [half, tall] = [Math.ceil(w / HALF), Math.ceil(h / HALF)];
    scene.add.image(0, 0, stage.picture('metro-coach', paintCoach(half, tall))).setOrigin(0).setScale(HALF).setDepth(10);
    this.seatAt = seats(half).map(x => x * HALF);
    // Whoever has to stand must not be looking at an empty seat.
    const taken = (i: number): boolean => crush >= 0.2 || (i !== MINE && (i * 5 + seed) % 8 < 3);
    this.sitters = this.seatAt.map((x, i) => taken(i) ? this.sitter(SITTERS[(i + seed) % SITTERS.length], x) : null);
    this.standers = STANDERS.slice(0, Math.round(crush * STANDERS.length)).map((look, i) => stage.person(look, w / 2 + SPOTS[i], FEET.stand + (i % 3) * 7 - 6, 20 + i % 3, [0, 6, 9][(i + seed) % 3]).setScale(HALF));
    this.me = stage.me(w / 2, FEET.stand + 6, 24).setScale(HALF);
    this.friend = friend ? stage.friend(friend, w / 2 + 44, FEET.stand + 4, 23, 6).setScale(HALF) : null;
    scene.add.image(0, 0, stage.picture('metro-rails', paintRails(half, tall))).setOrigin(0).setScale(HALF).setDepth(30);
    const strap = stage.picture('metro-strap', paintStrap());
    this.straps = Array.from({ length: Math.floor(w / 30) }, (_, i) => scene.add.image(w / 2 + (i - Math.floor(w / 60)) * 30 + 15, COACH.rail * HALF + 2, strap).setOrigin(0.5, 0).setScale(HALF).setDepth(29));
    this.letters = scene.add.image(3 * HALF, HALF, stage.picture('metro-letters', paintLetters(''))).setOrigin(0).setScale(HALF).setDepth(31);
  }

  private sitter(look: string, x: number): Image {
    return this.stage.person(look, x, FEET.sit, 15, POSE.sit).setScale(HALF);
  }

  announce(words: string): void {
    if (words === this.words) return;
    this.words = words;
    this.letters.setTexture(this.stage.picture('metro-letters', paintLetters(words)));
  }

  /** Where two people sit who are talking to each other. */
  pair(i: number): [number, number] {
    const [a, b] = i % 2 ? [4, 5] : [0, 1];
    return [this.seatAt[a], this.seatAt[b]];
  }

  get seat(): number {
    return this.seatAt[MINE];
  }

  /** The one by the door gets up and goes. */
  free(): void {
    const leaving = this.sitters[MINE];
    this.sitters[MINE] = null;
    if (!leaving) return;
    leaving.setFrame(`${leaving.name}:${3}`).setDepth(16);
    this.stage.scene.tweens.add({ targets: leaving, x: this.stage.w / 2, alpha: 0, duration: 900, onComplete: () => leaving.destroy() });
  }

  take(look: string): void {
    this.sitters[MINE] = this.sitter(look, this.seat);
  }

  enter(look: string): void {
    const { scene, w } = this.stage;
    this.lady = this.stage.person(look, w / 2, COACH.sitting * HALF + 4, 22, 0).setScale(HALF).setAlpha(0);
    scene.tweens.add({ targets: this.lady, alpha: 1, x: this.seat + 34, y: FEET.stand - 4, duration: 1100 });
  }

  get ladyAt(): number {
    return this.lady?.x ?? this.seat;
  }

  /** She sits down where he was, or where the young man was. */
  settle(where: 'mine' | 'his'): void {
    const { lady, stage } = this;
    if (!lady) return;
    this.lady = null;
    const i = where === 'mine' ? MINE : 2;
    const up = this.sitters[i];
    if (where === 'his' && up) {
      up.setFrame(`${up.name}:0`).setDepth(21);
      stage.scene.tweens.add({ targets: up, x: up.x - 26, y: FEET.stand - 8, duration: 500 });
    }
    lady.setFrame(`${lady.name}:${POSE.sit}`).setDepth(15);
    this.sitters[i] = lady;
    stage.scene.tweens.add({ targets: lady, x: this.seatAt[i], y: FEET.sit, duration: 420 });
  }

  /** Everybody leans the way the train wants, he most of all. */
  update(lean: number, speed: number, seated: boolean): void {
    const { stage: { clock, w }, me } = this;
    const swing = lean * 9 + Math.sin(clock * 2.3) * 2 * speed;
    for (const [i, strap] of this.straps.entries()) strap.setAngle(Math.round(swing + Math.sin(clock * 3 + i) * 2 * speed));
    for (const [i, one] of this.standers.entries()) one.setX(w / 2 + SPOTS[i] + Math.round(lean * 3 + Math.sin(clock * 2 + i) * speed));
    if (seated) {
      me.setPosition(this.seat, FEET.sit + 6).setFrame(0).setCrop(0, 0, me.width, me.height - 6).setDepth(15.5).setAngle(0);
      return;
    }
    me.setCrop().setDepth(24).setPosition(w / 2 + Math.round(lean * 30), FEET.stand + 6).setAngle(Math.round(lean * 5) * 3).setFrame(Math.abs(lean) > 0.3 ? (lean < 0 ? 6 : 9) + 1 + Math.floor(clock * 9) % 2 : 0);
    this.friend?.setX(w / 2 + 44 + Math.round(lean * 5));
  }
}
