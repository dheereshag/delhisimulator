import type Phaser from 'phaser';
import type { Point, Spot } from '../world.ts';
import type { Act, Party } from './party.ts';
import { jet, rim, type Shell } from './sparks.ts';

type Kind = 'fountain' | 'wheel' | 'rocket';
interface Piece { kind: Kind; color: number; shell?: Shell }

/** The middle of the cricket ground, where nothing can catch fire except a reputation. */
const PADS: readonly Point[] = [{ x: 592, y: 1334 }, { x: 640, y: 1342 }, { x: 688, y: 1334 }];
const [RED, GOLD, BLUE, GREEN, PINK, VIOLET] = [0xff3a30, 0xffb030, 0x3a90ff, 0x40e060, 0xff50b0, 0xa050ff];

/** One box: three rounds of three, and something at the bottom that nobody ordered. */
const BOX: ReadonlyArray<readonly Piece[]> = [
  [{ kind: 'fountain', color: GOLD }, { kind: 'wheel', color: RED }, { kind: 'rocket', color: BLUE, shell: 'peony' }],
  [{ kind: 'wheel', color: GREEN }, { kind: 'rocket', color: PINK, shell: 'ring' }, { kind: 'fountain', color: VIOLET }],
  [{ kind: 'rocket', color: RED, shell: 'palm' }, { kind: 'fountain', color: BLUE }, { kind: 'rocket', color: GOLD, shell: 'heart' }],
];
const NAMES: Record<Kind, string> = { fountain: 'Light the fountain', wheel: 'Light the wheel', rocket: 'Light the rocket' };
const BURNS: Record<Kind, number> = { fountain: 6.5, wheel: 5.5, rocket: 0 };
const FUSE = 1.9;
/** Anybody nearer than this when it goes off smells of it until Tuesday. */
const SAFE = 34;
const SWAY = 0.34;
/** How far a rocket may lean before it stops being ours. */
const ASTRAY = 0.2;
const FINALE = { shells: 15, every: 0.42 } as const;
const SHELLS: readonly Shell[] = ['peony', 'willow', 'ring', 'crackle', 'palm', 'heart'];
const COLORS = [RED, GOLD, BLUE, GREEN, PINK, VIOLET];

interface Pad { at: Point; image: Phaser.GameObjects.Image; piece: Piece; fuse: number; burning: number; turn: number; spot: Spot; state: 'waiting' | 'lit' | 'burning' | 'spent' }
interface Rocket extends Point { vx: number; vy: number; left: number; piece: Piece; from: Point }

/** He lights, he steps back, and the ground turns every colour there is. */
export class Fireworks implements Act {
  private pads: Pad[] = [];
  private rockets: Rocket[] = [];
  private round = 0;
  private clock = 0;
  private finale = 0;
  private fired = 0;
  private singed = false;
  /** The most that was ever in the air at once. */
  private together = 0;

  constructor(private readonly party: Party, private readonly done: (together: number) => void) {
    this.layOut();
  }

  private layOut(): void {
    this.pads = BOX[this.round].map((piece, i) => this.stand(piece, PADS[i]));
  }

  private stand(piece: Piece, at: Point): Pad {
    const image = this.party.put(piece.kind, at);
    const pad = { at, image, piece, fuse: FUSE, burning: BURNS[piece.kind], turn: 0, state: 'waiting' } as Pad;
    pad.spot = this.party.first({ id: `festival-pad-${at.x}`, at, radius: 22, prompt: () => pad.state === 'waiting' ? NAMES[piece.kind] : null, use: () => this.light(pad) });
    return pad;
  }

  private light(pad: Pad): void {
    pad.state = 'lit';
    this.party.world.audio.cue('sparkler', { volume: 0.09 });
  }

  /** Everybody looks up, and so does the picture. The street pulls it back by itself afterwards. */
  private lookUp(dt: number): void {
    this.party.world.scene.cameras.main.followOffset.y += (this.finale ? 74 : 52) * Math.min(1, dt * 3);
  }

  update(dt: number): void {
    if (!this.party.within(PADS[1], 300)) return this.party.end();
    this.clock += dt;
    this.party.show.darken(0.34);
    this.lookUp(dt);
    if (this.finale) return this.finish(dt);
    for (const pad of this.pads) this.burn(pad, dt);
    this.fly(dt);
    const busy = this.pads.filter(({ state }) => state === 'burning').length + this.rockets.length;
    this.together = Math.max(this.together, busy);
    this.tell();
    if (!busy && this.pads.every(({ state }) => state === 'spent')) this.next();
  }

  private tell(): void {
    const waiting = this.pads.filter(({ state }) => state === 'waiting').length;
    this.party.track('festival-box', { title: waiting ? 'Light them, and step back' : 'Look up', icon: 'fest-rocket', order: 1, detail: waiting ? 'Two at once look better' : `Round ${this.round + 1} of ${BOX.length}` });
  }

  private next(): void {
    this.clear();
    this.party.cheer();
    if (++this.round < BOX.length) return this.layOut();
    this.finale = 0.01;
    this.party.world.speak('There is one more at the bottom of the box. It has no label.', 3000);
  }

  // --- On the ground ---

  private burn(pad: Pad, dt: number): void {
    const { at, piece, image } = pad;
    if (pad.state === 'waiting' && piece.kind === 'rocket') image.setRotation(Math.sin(this.clock * 1.6 + at.x) * SWAY);
    if (pad.state === 'lit') return this.fizz(pad, dt);
    if (pad.state !== 'burning') return;
    pad.burning -= dt;
    const heat = Math.min(1, pad.burning / 1.5, (BURNS[piece.kind] - pad.burning) * 2);
    if (piece.kind === 'fountain') this.spray(at, piece.color, heat, dt);
    else this.spin(pad, dt);
    if (pad.burning > 0) return;
    pad.state = 'spent';
    image.setFrame('burnt:0');
  }

  private fizz(pad: Pad, dt: number): void {
    const { at, image } = pad;
    if (Math.random() < 0.6) this.party.show.glow(jet(at.x, at.y - image.height + 9, 0.12, GOLD));
    if ((pad.fuse -= dt) > 0) return;
    this.scorch(at);
    if (pad.piece.kind === 'rocket') return this.launch(pad);
    pad.state = 'burning';
    this.party.world.audio.cue('rocket', { volume: 0.07, rate: pad.piece.kind === 'wheel' ? 1.5 : 0.7 });
  }

  private scorch(at: Point): void {
    const { world, show } = this.party;
    const [dx, dy] = [world.player.x - at.x, world.player.y - at.y];
    const far = Math.hypot(dx, dy) || 1;
    if (far > SAFE) return;
    show.scatter(...Array.from({ length: 14 }, () => ({ ...jet(world.player.x, world.player.y - 8, 0.2, 0x5a5254), gravity: -10, color: 0x5a5254, floor: undefined })));
    world.audio.cue('grunt', { volume: 0.1 });
    if (!this.singed) world.speak('I smell of celebration. Next time: light it, then walk.', 3000);
    this.singed = true;
  }

  private spray(at: Point, color: number, heat: number, dt: number): void {
    for (let n = dt * 170 * heat; Math.random() < n; n--) this.party.show.glow(jet(at.x, at.y, heat, color));
    this.party.show.flash({ x: at.x, y: at.y - 14 }, color, 2.4, 0.11 * heat, 0.12);
  }

  private spin(pad: Pad, dt: number): void {
    pad.turn += dt * 17;
    for (let n = dt * 170; Math.random() < n; n--) this.party.show.glow(rim(pad.at.x, pad.at.y, pad.turn + Math.random(), pad.piece.color));
    this.party.show.flash(pad.at, pad.piece.color, 1.8, 0.1, 0.12);
  }

  // --- In the air ---

  private launch(pad: Pad): void {
    const lean = pad.image.rotation;
    pad.state = 'spent';
    pad.image.setRotation(0).setFrame('burnt:0');
    this.rockets.push({ x: pad.at.x, y: pad.at.y - 16, vx: Math.sin(lean) * 125, vy: -Math.cos(lean) * 125, left: 0.8, piece: pad.piece, from: pad.at });
    this.party.world.audio.cue('rocket', { volume: 0.13 });
    if (Math.abs(lean) > ASTRAY) this.party.world.speak(lean > 0 ? 'That one has gone to see Mr Khanna.' : 'That one is going to live in the water tower.', 2800);
  }

  private fly(dt: number): void {
    this.rockets = this.rockets.filter(rocket => {
      rocket.x += rocket.vx * dt;
      rocket.y += rocket.vy * dt;
      this.party.show.glow({ ...jet(rocket.x, rocket.y + 12, 0.1, GOLD), vy: 30, gravity: 30 });
      if ((rocket.left -= dt) > 0) return true;
      this.party.show.open(rocket.piece.shell!, rocket, rocket.piece.color, { ground: { x: rocket.from.x, y: rocket.from.y - 10 } });
      return false;
    });
  }

  /** The last one does what the other nine did, and does not wait to be asked. */
  private finish(dt: number): void {
    this.finale += dt;
    this.party.track('festival-box', { title: 'Look up', icon: 'fest-rocket', order: 1 });
    if (this.finale > 2.4 + this.fired * FINALE.every && this.fired < FINALE.shells) {
      const n = this.fired++;
      const at = { x: 640 + Math.sin(n * 2.4) * 125, y: 1212 + (n * 37 % 62) };
      this.party.show.open(SHELLS[n % SHELLS.length], at, COLORS[(n * 5) % COLORS.length], { ground: { x: at.x, y: 1330 }, scale: 0.8 + n / FINALE.shells * 0.4 });
      if (n % 5 === 4) this.party.cheer();
    }
    if (this.finale < 2.4 + FINALE.shells * FINALE.every + 2) return;
    this.party.end();
    this.done(this.together);
  }

  private clear(): void {
    for (const { image, spot } of this.pads) {
      this.party.remove(image);
      this.party.drop(spot);
    }
    this.pads = [];
  }

  stop(): void {
    this.clear();
    this.party.track('festival-box', null);
  }
}
