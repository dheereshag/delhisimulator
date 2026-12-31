import type Phaser from 'phaser';
import { folk, POSE, type FolkId } from '../../art/landmarks/folk.ts';
import { registerSprite } from '../../textures.ts';
import { spool } from './art.ts';
import type { Point, LineMove } from './flight.ts';
import { HOME, type Flier } from './match.ts';
import { ourRoof, OUR_ROOF, roofsBack, roofsFront, STRIP, THEIR_FEET } from './roofs.ts';

type Sprite = Phaser.GameObjects.Sprite;

/** Who stands on the other roof. Everybody else is whoever was free. */
const BODIES: Record<string, FolkId | 'neha' | 'aunty'> = {
  pappu: 'boy', twins: 'schoolboy', sharma: 'uncleSweater', dolly: 'student', raju: 'coder', guddu: 'mason', aunty: 'aunty', neha: 'neha',
  ustad: 'kurta', harish: 'uncle',
};
const ANYBODY: readonly FolkId[] = ['salwar', 'clerk', 'sardar', 'jogger', 'salwarPink', 'visitor', 'girl', 'sareeGreen'];
const LOOKERS: readonly (readonly [who: FolkId, x: number])[] = [['sareeRed', 236], ['girl', 184], ['sareeCardigan', 704], ['schoolgirl', 636], ['sardarElder', 902], ['salwar', 842]];

/** The roofs at the bottom of the sky, and everybody standing on them. */
export class Crowd {
  private readonly scene: Phaser.Scene;
  private readonly people = new Map<number, Sprite>();
  private readonly lookers: Sprite[];
  private readonly spool: Sprite;
  private readonly arms: Phaser.GameObjects.Graphics;
  private readonly skin: number;
  private cheering = 0;
  private time = 0;
  private hauled = 0;

  constructor(scene: Phaser.Scene, texture: string, skin: string, light: number) {
    this.scene = scene;
    this.skin = parseInt(skin.slice(1), 16);
    this.roofs(light);
    this.lookers = LOOKERS.map(([who, x]) => this.stand(who, x).setTint(light));
    scene.add.sprite(HOME.x, HOME.y + 32, texture, 3).setOrigin(0.5, 1).setDepth(31).setTint(light);
    registerSprite(scene, 'kite-spool', spool);
    this.spool = scene.add.sprite(HOME.x + 22, HOME.y + 33, 'kite-spool', 0).setOrigin(0.5, 1).setDepth(31);
    this.arms = scene.add.graphics().setDepth(32);
  }

  private roofs(light: number): void {
    registerSprite(this.scene, 'kite-roofs-back', roofsBack);
    registerSprite(this.scene, 'kite-roofs-front', roofsFront);
    registerSprite(this.scene, 'kite-our-roof', ourRoof);
    const { add } = this.scene;
    add.image(0, STRIP.top, 'kite-roofs-back').setOrigin(0).setDepth(10).setTint(light);
    add.image(0, STRIP.top + STRIP.wall, 'kite-roofs-front').setOrigin(0).setDepth(12).setTint(light);
    add.image(OUR_ROOF.x, OUR_ROOF.bottom, 'kite-our-roof').setOrigin(0.5, 1).setDepth(30).setTint(light);
  }

  private stand(who: FolkId, x: number): Sprite {
    registerSprite(this.scene, 'kite-folk-' + who, folk[who]);
    return this.scene.add.sprite(x, THEIR_FEET, 'kite-folk-' + who, 0).setOrigin(0.5, 1).setDepth(11);
  }

  /** Puts somebody under his kite. */
  arrive({ craft: { anchor }, rival }: Flier): void {
    this.people.get(anchor.x)?.destroy();
    const who = BODIES[rival!.id] ?? ANYBODY[Math.abs(Math.round(anchor.x + rival!.name.length * 7)) % ANYBODY.length];
    const sprite = who === 'neha' || who === 'aunty'
      ? this.scene.add.sprite(anchor.x, THEIR_FEET, 'person-' + who, 3).setOrigin(0.5, 1).setDepth(11)
      : this.stand(who, anchor.x).setFrame(3);
    this.people.set(anchor.x, sprite);
  }

  /** Everybody who is not flying throws up his arms. */
  cheer(seconds = 1.6): void {
    this.cheering = seconds;
  }

  update(dt: number, line: LineMove, to: Point): void {
    this.time += dt;
    this.cheering -= dt;
    const up = this.cheering > 0 && Math.floor(this.time * 6) % 2 === 0;
    for (const sprite of this.lookers) sprite.setFrame(up ? POSE.cheer : 0);
    if (line !== 'hold') this.hauled += dt * (line === 'pull' ? 7 : 11);
    this.spool.setFrame(line === 'run' ? Math.floor(this.time * 14) % 3 : 0);
    this.drawArms(line, to);
  }

  /** Hand over hand, along the line. */
  private drawArms(line: LineMove, to: Point): void {
    const far = Math.hypot(to.x - HOME.x, to.y - HOME.y) || 1;
    const [ux, uy] = [(to.x - HOME.x) / far, (to.y - HOME.y) / far];
    this.arms.clear().fillStyle(this.skin);
    for (const side of [-1, 1]) {
      const reach = 3 + (line === 'hold' ? side * 2 : Math.sin(this.hauled + side * 1.6) * 4);
      const [handX, handY] = [HOME.x + ux * reach + side, HOME.y + uy * reach + 3];
      const [fromX, fromY] = [HOME.x + side * 5, HOME.y + 17];
      for (let i = 0; i <= 14; i++) this.arms.fillRect(Math.round(fromX + (handX - fromX) * i / 14) - 1, Math.round(fromY + (handY - fromY) * i / 14), 2, 1);
    }
  }
}

