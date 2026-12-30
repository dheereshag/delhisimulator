import { walkersOf } from '../../../art/abroad/people.ts';
import { HALL, Tray as Rules } from '../rules/tropics.ts';
import type { Scenery } from '../scenery.ts';
import type { Act, ActStage } from '../stage.ts';
import { backcloth, local, painted, steering, type Image, type Steering } from './kit.ts';

const FROM = 250;
const SOUP = ['Paiseh! Sorry!', 'That was table seven’s knee.', 'Hot! Mind the hot!', 'It is only soup. It is on everybody, but it is only soup.'];

/** Six bowls for table nine. Between here and there: lunch. */
export class Tray implements Act {
  private readonly game = new Rules(Math.random);
  private readonly hall: Scenery;
  private readonly me: Image;
  private readonly tray: Image;
  private readonly bowls: Image[];
  private readonly crowd: Image[];
  private readonly elbow: Image;
  private readonly keys: Steering;
  private readonly slow: () => boolean;

  constructor(private readonly stage: ActStage) {
    const { w, h } = stage;
    this.hall = backcloth(stage, 'singapore', { x: FROM, y: 300 - h, scale: 1 });
    const looks = walkersOf('singapore');
    this.crowd = Array.from({ length: 18 }, (_, i) => local(stage, 'singapore', looks[i % looks.length], 0, 0, i % 3 ? 10 : 30, i % 3 ? 12 : 3));
    this.elbow = local(stage, 'singapore', 'uncleShorts', 0, 0, 22);
    this.me = stage.me(w * 0.4, h - 36, 20, 9).setScale(2);
    this.tray = painted(stage, 'tray', 84, 6, (p) => { p.box(0, 0, 84, 5, '#d8543a', '#ff9a7a', '#8a2a1a'); }, 24);
    this.bowls = Array.from({ length: 6 }, (_, i) => painted(stage, 'soup' + i % 2, 15, 13, (p) => {
      p.line(5, 0, 6, 3, '#ffffff', 0.7);
      p.line(9, 1, 8, 3, '#ffffff', 0.5);
      p.rect(0, 4, 15, 3, i % 2 ? '#e8a13f' : '#d8782a');
      for (let y = 6; y < 13; y++) p.rect(1 + (y - 6) * 0.7, y, 13 - Math.floor((y - 6) * 0.7) * 2, 1, i % 2 ? '#3f7fc0' : '#f4f1ea');
    }, 23));
    this.keys = steering(stage);
    this.slow = stage.hold('S DOWN');
    stage.audio.bed('crowd', 0.16);
    stage.say('Table nine! And do not run. And hurry.', w / 2, 90, 3);
    this.draw();
  }

  update(dt: number): void {
    const { game, stage } = this;
    if (!game.over) {
      const event = game.step(dt, this.keys.x(), this.slow());
      if (event) this.happen(event);
      if (game.over) stage.end({ quality: game.quality, score: Math.round(game.quality * 100), words: game.soup === 6 ? 'Six. Not a drop' : game.soup > 0 ? `${game.soup} of six soups` : 'A tray. A clean one' });
    }
    this.draw();
  }

  private happen(event: 'shove' | 'spill'): void {
    const { stage, me, game } = this;
    if (event === 'shove') return stage.audio.cue('bounce', { volume: 0.07 });
    stage.audio.cue('splash', { volume: 0.14 });
    stage.shout('One less', 'bad');
    stage.scene.cameras.main.shake(160, 0.005);
    stage.say(SOUP[game.soup % SOUP.length], me.x + 70, me.y - 80, 1.9);
  }

  private draw(): void {
    const { game, stage: { w, h, clock }, me, tray } = this;
    this.hall.look(FROM + game.x * 0.42);
    me.setFrame(game.over ? 9 : 10 + Math.floor(game.x / 9) % 2);
    const [cx, cy, angle] = [me.x + 2, me.y - 50, game.lean * 0.5];
    tray.setPosition(cx, cy + 3).setOrigin(0.5).setRotation(angle);
    for (const [i, bowl] of this.bowls.entries()) {
      const along = (i - 2.5) * 13.5;
      bowl.setVisible(i < game.soup).setPosition(cx + Math.cos(angle) * along, cy + Math.sin(angle) * along + 1).setRotation(angle * 0.7);
    }
    for (const [i, one] of this.crowd.entries()) {
      const x = ((i * 67 - game.x * (i % 3 ? 1 : 1.7)) % (w + 80) + w + 80) % (w + 80) - 40;
      one.setPosition(Math.round(x), i % 3 ? h - 78 + i % 2 * 7 : h + 12).setScale(i % 3 ? 1.5 : 2.4);
    }
    const { warning } = game;
    this.elbow.setVisible(!!warning).setPosition(cx - warning * 62, me.y - 2 - Math.abs(Math.sin(clock * 9)) * 5).setScale(2).setFrame(`uncleShorts:${warning > 0 ? 9 : 6}`);
  }

  view(): ReturnType<Act['view']> {
    const { game } = this;
    return { title: 'Lunch for table nine', stats: [['Soups', `${Math.max(0, game.soup)} of 6`], ['To the table', `${Math.max(0, Math.round((HALL.long - game.x) / 10))} m`]], meters: [{ label: 'Level', value: Math.round((1 - Math.abs(game.lean)) * 20) / 20, tone: Math.abs(game.lean) < 0.4 ? 'good' : 'bad' }], hint: 'Left and right: lean against it · Down: slowly, when somebody gets up' };
  }
}
