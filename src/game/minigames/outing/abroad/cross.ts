import { walkersOf } from '../../../art/abroad/people.ts';
import { Cross as Rules, FIELD } from '../rules/japan.ts';
import { type Act, type ActStage } from '../stage.ts';
import { backcloth, local, steering, walking, type Image, type Steering } from './kit.ts';

const POLITE = ['Sumimasen.', 'Ah. Sorry, sorry.', 'Please.', 'After you. No, after you.'];

/** Green, for thirty seconds, for everybody at once. */
export class Cross implements Act {
  private readonly game = new Rules(Math.random);
  private readonly crowd: Image[];
  private readonly me: Image;
  private readonly spot: Image;
  private readonly keys: Steering;
  private readonly left: number;
  private readonly drop: number;

  constructor(private readonly stage: ActStage) {
    const { w, h, scene } = stage;
    this.left = Math.round((w - FIELD.w) / 2);
    this.drop = h - FIELD.foot - 14;
    backcloth(stage, 'tokyo', { x: 476 - w / 2, y: 300 - h, scale: 1 });
    const looks = walkersOf('tokyo');
    this.crowd = this.game.people.map((_, i) => local(stage, 'tokyo', looks[i % looks.length], 0, 0, 10));
    this.me = stage.me(0, 0, 10, 9);
    this.spot = scene.add.image(this.left + FIELD.middle, this.drop + 184, 'glow').setScale(1.3, 0.6).setTint(0xffd24a).setBlendMode('ADD').setDepth(5);
    this.keys = steering(stage);
    stage.press('SPACE E', () => this.shoot());
    stage.audio.bed('crowd', 0.12);
    stage.audio.cue('metro-chime', { volume: 0.08 });
    stage.say('Everybody goes. Nobody touches. In the middle: one photograph.', w / 2, 90, 3);
    this.draw();
  }

  private shoot(): void {
    const { stage, game } = this;
    const shot = game.shoot();
    if (shot === null) return;
    stage.audio.cue('tick', { volume: 0.3, rate: 0.8 });
    stage.scene.cameras.main.flash(200, 255, 252, 240);
    this.spot.setVisible(false);
    stage.shout(shot > 0.75 ? 'Right in the middle' : shot > 0.3 ? 'Nearly the middle' : 'A photograph of a kerb', shot > 0.75 ? 'gold' : 'info');
  }

  update(dt: number): void {
    const { game, stage, keys } = this;
    if (!game.over) {
      if (game.step(dt, keys.x(), keys.y()) === 'bump') {
        stage.scene.cameras.main.shake(90, 0.003);
        stage.say(POLITE[game.bumps % POLITE.length], this.left + game.x, this.drop + game.y - 30, 1.2);
      }
      if (game.over) stage.end({ quality: game.quality, score: Math.round(game.quality * 100), words: game.arrived ? game.bumps ? 'Across, with apologies' : 'Across, like everybody' : 'Red. Two thousand people, and me' });
    }
    this.draw();
  }

  private draw(): void {
    const { game, left, drop, stage, keys, me, crowd } = this;
    me.setPosition(Math.round(left + game.x), Math.round(drop + game.y)).setDepth(10 + game.y / 1000).setFrame(walking(stage.clock, keys.x(), keys.y()) || 9);
    for (const [i, one] of game.people.entries()) {
      const step = 1 + Math.floor(stage.clock * one.pace / 5.5 + i) % 2;
      crowd[i].setPosition(Math.round(left + one.x), Math.round(drop + one.y)).setDepth(10 + one.y / 1000).setFrame(`${crowd[i].name}:${(one.way > 0 ? 9 : 6) + step}`);
    }
    this.spot.setAlpha(0.5 + Math.sin(stage.clock * 4) * 0.2);
  }

  view(): ReturnType<Act['view']> {
    const { game } = this;
    return { title: 'The great crossing', stats: [['Green for', `${Math.ceil(game.left)} s`], ['Elbows', String(game.bumps)], ['Photograph', game.photo === null ? 'not yet' : `${Math.round(game.photo * 100)}%`]], hint: 'Arrow keys: walk · Space: take the photograph in the light' };
  }
}
