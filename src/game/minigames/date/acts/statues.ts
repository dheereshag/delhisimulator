import type Phaser from 'phaser';
import { posing } from '../../../art/dating/props.ts';
import { little } from '../../../art/dating/little.ts';
import { APPEARANCE } from '../../../art/dating/wardrobe.ts';
import { clothesOf, heroSprite, signature } from '../../../art/hero.ts';
import { figureOf } from '../../../life/body.ts';
import { SKINS } from '../../../life/look.ts';
import { registerSprite } from '../../../textures.ts';
import { POSES, Statues as Rules, type Pose } from '../rules/statues.ts';
import { DEPTH, type Act, type DateStage } from '../stage.ts';

type Image = Phaser.GameObjects.Image;
const KEYS: Readonly<Record<Pose, string>> = { left: 'A LEFT', right: 'D RIGHT', up: 'W UP', down: 'S DOWN' };
const CAUGHT = ['Sir. Madam. Please do not become part of the collection.', 'I can see you breathing, sir.', 'The one on the left is new. I know this room.'];

/** A statue, two people being the same statue, and a guard with thirty years in this room. */
export class Statues implements Act {
  private readonly rules = new Rules(Math.random);
  private readonly statue: Image;
  private readonly guard: Image;
  private readonly people: Image[];
  private readonly floor: number;

  constructor(private readonly stage: DateStage) {
    const { w, h, scene, who, clothes, state } = stage;
    stage.bare(false, false);
    this.floor = h - 62;
    const floor = stage.pen(DEPTH.far);
    // A curtain, because one statue behind another looks like a mistake.
    floor.fillStyle(0x7a2f38).fillRect(w / 2 - 50, 34, 100, this.floor - 56).fillStyle(0xc99a3a).fillRect(w / 2 - 54, 30, 108, 5);
    for (let x = w / 2 - 44; x < w / 2 + 48; x += 14) floor.fillStyle(0x5f232c).fillRect(Math.round(x), 35, 4, this.floor - 57);
    floor.fillStyle(0x7a5a40).fillRect(0, this.floor - 22, w, h).fillStyle(0x94704f).fillRect(0, this.floor - 22, w, 3);
    floor.fillStyle(0xcfc2a8).fillRect(w / 2 - 34, this.floor - 34, 68, 26).fillStyle(0xf0e6cf).fillRect(w / 2 - 38, this.floor - 38, 76, 5);
    this.statue = stage.image('date-marble', w / 2, this.floor - 36, DEPTH.things, 3);
    const figure = { ...figureOf(state), outfit: stage.outfit };
    const aman = heroSprite(figure, true);
    const mine = `date-pose-him-${figure.outfit}-${signature(figure)}`;
    registerSprite(scene, mine, posing(p => aman.draw(p, 0), clothesOf(figure).shirt, SKINS[figure.look.skin], -2, -3));
    this.people = [stage.image(mine, w / 2 - 92, this.floor + 16, DEPTH.things, 3)];
    if (who) {
      const [her, key] = [little(who, clothes!), `date-pose-${who}-${clothes!.top.slice(1)}`];
      registerSprite(scene, key, posing(p => her.draw(p, 0), clothes!.top, APPEARANCE[who].skin));
      this.people.push(stage.image(key, w / 2 + 92, this.floor + 16, DEPTH.things, 3));
    }
    this.guard = stage.image('date-guard', w - 48, this.floor + 8, DEPTH.things + 1, 3);
    for (const pose of POSES) stage.press(KEYS[pose], () => this.strike(pose));
  }

  private strike(pose: Pose): void {
    const { rules, stage, people } = this;
    const how = rules.strike(pose);
    if (!how) return;
    people[0].setFrame(POSES.indexOf(pose));
    if (how === 'good') {
      if (people[1]) stage.scene.time.delayedCall(90, () => people[1].active && people[1].setFrame(POSES.indexOf(pose)));
      stage.audio.cue('pop', { volume: 0.09 });
      stage.shout('Marble', 'gold');
    } else if (how === 'caught') {
      stage.audio.play('whistle');
      stage.say(CAUGHT[rules.caught % CAUGHT.length], this.guard.x - 40, this.floor - 100, 2.4);
    } else stage.audio.cue('tap', { volume: 0.05 });
  }

  update(dt: number): void {
    const { rules, stage, guard } = this;
    const event = rules.step(dt);
    if (event === 'cough') stage.audio.cue('grunt', { volume: 0.05, rate: 1.3 });
    if (event === 'cough') stage.say('Hm-hm.', guard.x - 10, this.floor - 100, 0.7);
    guard.setFrame({ away: 0, cough: 1, looks: 2 }[rules.guard]);
    this.statue.setFrame(POSES.indexOf(rules.statue));
    if (rules.over) stage.end({ quality: rules.quality, words: rules.caught >= 4 ? 'Shown the door, politely' : `${rules.right} of ${rules.rounds}` });
  }

  view(): ReturnType<Act['view']> {
    const { rules } = this;
    return {
      title: 'Be the statue', stats: [['Poses', `${rules.right} of ${rules.rounds}`], ['Seen', `${rules.caught} of 4`]],
      hint: rules.guard === 'looks' ? 'He is looking. Do not touch anything' : 'Arrow keys for the arms of the statue, while the guard looks away',
      meters: [{ label: 'This pose', value: Math.max(0, rules.time / 6), tone: rules.guard === 'away' ? 'good' : 'bad' }],
    };
  }
}
