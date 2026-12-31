import type Phaser from 'phaser';
import { castKey } from '../../../art/gig/cast.ts';
import { LENGTH, Tray as Rules, type Peril } from '../rules/tray.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

const PASSERS = { uncle: 'uncle', child: 'girl', rug: 'musician', aunty: 'aunty' } as const;
const SAYS: Readonly<Record<Peril['kind'], string>> = { uncle: 'Son, how many horsepower?', child: 'Are you the husband?', rug: 'Mind the rug. The rug!', aunty: 'So thin! Look how thin!' };

/** Six full cups, held out in front of him, on the longest walk in the city. */
export class Tray implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly left: () => boolean;
  private readonly right: () => boolean;
  private readonly tray: Phaser.GameObjects.Image;
  private readonly cups: Phaser.GameObjects.Image[];
  private readonly y: number;

  constructor(private readonly stage: DateStage) {
    const { w, table, him, her } = stage;
    this.left = stage.hold('A LEFT');
    this.right = stage.hold('D RIGHT');
    him.image.setX(w / 2);
    her?.image.setVisible(false);
    him.toward = { yaw: 0, look: 0, nod: 1 };
    this.y = table + 26;
    this.tray = stage.image('date-tray', w / 2, this.y, DEPTH.things + 3, 2).setOrigin(0.5);
    this.cups = Array.from({ length: 6 }, () => stage.image('date-teacup', 0, 0, DEPTH.things + 2, 2));
  }

  /** Whoever is passing comes in from the side he pushes from, and goes on. */
  private pass({ kind, push }: Peril): void {
    const { stage } = this;
    const side = push > 0 ? -1 : 1;
    const someone = stage.little(castKey(PASSERS[kind]), stage.w / 2 + side * 260, stage.table + 34, push > 0 ? 9 : 6, DEPTH.things + 4).setScale(3);
    stage.scene.tweens.add({ targets: someone, x: stage.w / 2 + side * 124, duration: 260, yoyo: true, hold: 700, onComplete: () => someone.destroy() });
    stage.say(SAYS[kind], stage.w / 2 + side * 110, stage.table - 60, 1.6);
  }

  update(dt: number): void {
    const { rules, stage, tray, cups } = this;
    const { hit, spilt } = rules.step(dt, Number(this.right()) - Number(this.left()));
    if (hit) this.pass(hit);
    if (spilt) {
      stage.audio.cue('crash', { volume: 0.08 });
      stage.shout('One less', 'bad');
      stage.him.face = 'surprised';
    }
    const angle = rules.tilt * 24;
    tray.setAngle(angle);
    cups.forEach((cup, i) => {
      const along = (i - 2.5) * 30;
      const turn = angle * Math.PI / 180;
      cup.setVisible(i < rules.cups).setAngle(angle).setPosition(tray.x + along * Math.cos(turn) + 6 * Math.sin(turn), tray.y + along * Math.sin(turn) - 4);
    });
    if (rules.over) stage.end({ quality: rules.quality, words: rules.cups === 6 ? 'Every cup' : rules.cups ? `${rules.cups} cups arrive` : 'There is water' });
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return { title: 'Carry the tea', stats: [['Cups', String(rules.cups)], ['To the sofa', `${Math.max(0, Math.ceil(LENGTH - rules.at))} steps`]], hint: 'A and D, or left and right, to level the tray' };
  }
}
