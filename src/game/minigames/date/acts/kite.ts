import type Phaser from 'phaser';
import { HAPPY, Kite as Rules } from '../rules/kite.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

const SAYS = { gust: ['Gust! Let it run!', 'Loose! Loose!'], lull: ['It is dropping. Reel!', 'Wind it in. In!'], snap: ['...And there it goes. Lovely.', 'That was my favourite one. There are nine more.'] } as const;

/** She has the string. He has the reel, behind her, which is where a kite is won. */
export class Kite implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly held: () => boolean;
  private readonly kite: Phaser.GameObjects.Image;
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly hand: { x: number; y: number };

  constructor(private readonly stage: DateStage) {
    const { w, table } = stage;
    this.held = stage.hold('SPACE E D RIGHT');
    this.pen = stage.pen(DEPTH.far);
    this.kite = stage.image('date-kite', w * 0.7, 90, DEPTH.far + 1, 1).setOrigin(0.5);
    this.hand = { x: (stage.her ?? stage.him).image.x + 50, y: table - 14 };
    for (const actor of [stage.him, stage.her]) if (actor) actor.toward = { yaw: 0.6, look: 0.3, nod: -3 };
    stage.audio.bed('wind', 0.09);
  }

  update(dt: number): void {
    const { rules, stage } = this;
    const event = rules.step(dt, this.held());
    if (event) {
      const words = SAYS[event];
      if (stage.her) stage.her.face = event === 'snap' ? 'laugh' : 'surprised';
      if (stage.her) stage.say(words[Math.floor(stage.clock) % words.length], stage.her.image.x, stage.table - 120, 1.7);
      stage.audio.cue(event === 'snap' ? 'kite-cut' : 'whoosh', { volume: 0.07 });
    }
    this.draw();
    if (rules.over) stage.end({ quality: rules.quality, words: rules.quality > 0.75 ? 'The highest one up there' : rules.quality > 0.4 ? 'Over the water tanks' : 'Mostly roofs' });
  }

  private draw(): void {
    const { rules, pen, kite, hand, stage: { w, table, clock } } = this;
    const x = Math.round(w * 0.86 - rules.height * w * 0.2 + Math.sin(clock * 1.3) * 12 + rules.wind * 40);
    const y = Math.round(table - 40 - rules.height * (table - 90) + Math.sin(clock * 2.1) * 4);
    kite.setPosition(x, y).setAngle(Math.sin(clock * 1.8) * 9 + rules.wind * 30).setVisible(rules.gone <= 0);
    pen.clear();
    if (rules.gone > 0) return;
    const sag = (1 - rules.pull) * 60;
    pen.lineStyle(1, rules.pull > 0.88 ? 0xe8503f : 0xffffff, 0.9).beginPath().moveTo(hand.x, hand.y);
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      pen.lineTo(hand.x + (x - hand.x) * t, hand.y + (y - hand.y) * t + Math.sin(t * Math.PI) * sag);
    }
    pen.strokePath();
    this.gauge();
  }

  private gauge(): void {
    const { pen, rules, stage: { w, table } } = this;
    const [left, top, wide] = [w / 2 - 90, table + 30, 180];
    pen.setDepth(DEPTH.things);
    pen.fillStyle(0x1d1719).fillRect(left - 3, top - 3, wide + 6, 16).fillStyle(0x5a6a78).fillRect(left, top, wide, 10).fillStyle(0x5fae6a).fillRect(left + wide * HAPPY[0], top, wide * (HAPPY[1] - HAPPY[0]), 10).fillStyle(0xc8402f).fillRect(left + wide * 0.92, top, wide * 0.08, 10);
    pen.fillStyle(0xfff3c8).fillRect(Math.round(left + wide * rules.pull) - 2, top - 6, 5, 22);
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return { title: 'The reel', stats: [['Height', `${Math.round(rules.height * 100)} m`], ['Kites lost', String(rules.snaps)], ['Light left', `${Math.ceil(34 - Math.min(34, rules.time))} s`]], hint: 'Hold E to reel in, let go to let it run. Keep the string in the green' };
  }
}
