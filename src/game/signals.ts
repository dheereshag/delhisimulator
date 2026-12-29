import type Phaser from 'phaser';
import { CROSSINGS, lightAt, phaseAt, STOP_OFFSET, type Signal } from './traffic.ts';

const lamps = [
  { light: 'red', color: 0xff423b },
  { light: 'amber', color: 0xffbe26 },
  { light: 'green', color: 0x36f595 },
];

function drawHead(g: Phaser.GameObjects.Graphics, x: number, y: number, light: Signal['light']): void {
  g.fillStyle(0x211e2a).fillRect(x - 2, y - 29, 4, 29).fillRect(x - 4, y - 3, 8, 3);
  g.fillStyle(0xaaa499).fillRect(x - 1, y - 23, 1, 19);
  g.fillStyle(0x171924).fillRoundedRect(x - 6, y - 46, 12, 26, 2);
  g.lineStyle(1, 0xe2b74e).strokeRoundedRect(x - 6, y - 46, 12, 26, 2);
  lamps.forEach((lamp, i) => {
    const cy = y - 40 + i * 7;
    const on = light === lamp.light;
    g.fillStyle(lamp.color, on ? 1 : 0.18).fillCircle(x, cy, 2.8);
    if (on) {
      g.fillStyle(lamp.color, 0.23).fillCircle(x, cy, 5);
      g.fillStyle(0xffffff, 0.85).fillRect(x - 1, cy - 2, 2, 1);
    }
  });
}

export class CrossingLights {
  readonly signals: Signal[] = CROSSINGS.map((x, i) => ({ x, light: lightAt(phaseAt(0, i)), walk: false }));
  private readonly heads: Phaser.GameObjects.Graphics[][];
  private readonly halos: Phaser.GameObjects.Graphics[][];
  private seconds = 0;

  constructor(scene: Phaser.Scene, glowDepth: number) {
    this.heads = this.signals.map(({ x }) => [
      scene.add.graphics({ x: x - STOP_OFFSET, y: 334 }).setDepth(334),
      scene.add.graphics({ x: x + STOP_OFFSET, y: 437 }).setDepth(437),
    ]);
    this.halos = this.heads.map(pair => pair.map(({ x, y }) => scene.add.graphics({ x, y }).setDepth(glowDepth)));
    this.signals.forEach((signal, i) => this.draw(signal, i));
  }

  update(dt: number, player: Phaser.GameObjects.Sprite): void {
    this.seconds += dt;
    for (let i = 0; i < this.signals.length; i++) {
      const signal = this.signals[i];
      for (let j = 0; j < this.heads[i].length; j++) {
        const head = this.heads[i][j];
        const behind = player.y <= head.y && head.y - player.y < 48;
        const obscured = behind && Math.abs(player.x - head.x) < 15;
        head.setAlpha(obscured ? 0.35 : 1);
        this.halos[i][j].setVisible(!obscured);
      }
      const phase = phaseAt(this.seconds, i);
      const light = lightAt(phase);
      // Let the last vehicle clear and leave enough red time to reach the far curb.
      signal.walk = phase >= 14.8 && phase < 16.5;
      if (light === signal.light) continue;
      signal.light = light;
      this.draw(signal, i);
    }
  }

  private draw({ light }: Signal, index: number): void {
    for (const g of this.heads[index]) drawHead(g.clear(), 0, 0, light);
    const lamp = lamps.findIndex(item => item.light === light);
    const y = -40 + lamp * 7;
    for (const halo of this.halos[index]) {
      halo.clear().fillStyle(lamps[lamp].color, 0.12).fillCircle(0, y, 7);
      halo.fillStyle(lamps[lamp].color, 0.8).fillCircle(0, y, 2.5);
      halo.fillStyle(0xffffff, 0.85).fillRect(-1, y - 1, 2, 1);
    }
  }
}
