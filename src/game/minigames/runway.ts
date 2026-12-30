import type Phaser from 'phaser';
import { AIRPORT_ATLAS, airportSprites } from '../art/airport.ts';
import { COURSE, runSprites, STRETCH, stretches } from '../art/airport/runs.ts';
import { registerAtlas } from '../art/landmarks/atlas.ts';
import { vehicles } from '../art/vehicles.ts';
import { headingFrame } from '../art/voxel.ts';
import type { Tone } from '../bridge.ts';
import { mixColor } from '../light.ts';
import { registerSprite, registerTurntable } from '../textures.ts';
import { Minigame } from './base.ts';
import { EVERY, LENGTH, minutesOf, scoreOf, type KindId, type Skin } from './runway/course.ts';
import { Runner } from './runway/runner.ts';
import { NEEDED, Traffic } from './runway/traffic.ts';

type Image = Phaser.GameObjects.Image;

const VIEW = { w: 420, h: 250 } as const;
const HIS_Y = 192;
const CALL_REST = 1.6;
/** Night at the start of the drive, and the first grey at its end. */
const NIGHT = [0x5a649a, 0xc0a8b4] as const;

const TALK = ['Mr Gill: I am awake. I was looking inwards.', 'Mr Gill: Yes, sir. Two daughters, sir. One is a doctor, one is cleverer.', 'Mr Gill: Since four o’clock. Yesterday’s four o’clock.', 'Mr Gill: Sing? … I know one. It has nineteen verses.', 'Mr Gill: Airport. Yes. Which one?'];
const sorry = (gate: number): string[] => ['Excuse me.', `Gate ${gate}, sorry.`, 'I am a plane. Sorry. I have a plane.', 'Sorry, aunty. Sorry, uncle. Sorry, plant.'];
const HITS: Partial<Record<KindId, string>> = {
  cow: 'She was here before the road.', barrier: 'The barrier stands there to slow people down. It works.', truck: 'The truck has not noticed anything.', bike: 'On our side, without a helmet, with a goat. He waved.', car: 'We shall call that a greeting.', auto: 'Both drivers get out. Both get in again. It is four in the morning.',
  walker: 'Somebody’s coffee is now a joint possession.', coming: 'We both went left. Then we both went right.', wet: 'I have fallen over the sign that warns of falling.', carts: 'Thirty trolleys and one apology.', buggy: 'It says beep. It has been saying beep for some time.',
};

/** Four lanes and too little time: once with a driver who is asleep, once on his own two feet. */
export class Runway extends Minigame {
  private skin: Skin = 'road';
  private tiles: Image[] = [];
  private him!: Image;
  private beams: Image[] = [];
  private runner!: Runner;
  private traffic!: Traffic;
  private keys!: Record<'w' | 'a' | 's' | 'd' | 'up' | 'left' | 'down' | 'right' | 'space', Phaser.Input.Keyboard.Key>;
  private far = 0;
  private row = 0;
  private clock = 0;
  private rest = 0;
  private hits = 0;
  private jolts = 0;
  private talked = 0;
  private arrived = false;
  private said = '';
  private shown = '';

  constructor() {
    super('runway');
  }

  private get gate(): number { return this.options.gate as number; }

  protected begin(): void {
    this.skin = this.options.skin === 'hall' ? 'hall' : 'road';
    const road = this.skin === 'road';
    Object.assign(this, { tiles: [], beams: [], far: 0, row: 0, clock: 0, rest: 0, hits: 0, jolts: 0, talked: this.state.day, arrived: false, shown: '', said: road ? 'He drives like a man who sleeps. He sleeps. I steer from the back.' : `Gate 9 is now gate ${this.gate}. Gate ${this.gate} is in another weather.` });
    this.paint();
    this.runner = new Runner(this.skin, [COURSE.from + 8, COURSE.to - 8]);
    this.traffic = new Traffic(this, this.skin, this.state.day);
    this.keys = this.input.keyboard!.addKeys({ w: 'W', a: 'A', s: 'S', d: 'D', up: 'UP', left: 'LEFT', down: 'DOWN', right: 'RIGHT', space: 'SPACE' }, false) as typeof this.keys;
    this.press('E ENTER', () => this.speak());
    if (road) this.press('SPACE', () => this.horn());
    this.audio.bed(road ? 'wind' : 'crowd', 0.05);
    this.events.once('shutdown', () => this.audio.quiet());
    this.tell();
  }

  private paint(): void {
    const camera = this.cameras.main;
    camera.setBackgroundColor(this.skin === 'road' ? 0x232a3c : 0xd6d3c7).setRoundPixels(true);
    camera.setZoom(Math.max(1, Math.floor(Math.min(this.scale.width / VIEW.w, this.scale.height / VIEW.h)))).centerOn(VIEW.w / 2, VIEW.h / 2);
    registerSprite(this, `run-${this.skin}`, stretches[this.skin]);
    for (const [id, sprite] of Object.entries(runSprites)) registerSprite(this, `run-${id}`, sprite);
    registerAtlas(this, AIRPORT_ATLAS, airportSprites());
    if (this.skin === 'road') for (const key of NEEDED) registerTurntable(this, key, vehicles[key]);
    this.tiles = [0, 1, 2, 3].map(() => this.add.image(-STRETCH.left, 0, `run-${this.skin}`).setOrigin(0));
    if (this.skin === 'hall') this.him = this.add.image(210, HIS_Y, `aman-${this.state.outfit}`, 3).setOrigin(0.5, 1);
    else {
      this.him = this.add.image(210, HIS_Y, 'vehicle-car-3', headingFrame(-Math.PI / 2, 32));
      this.beams = [-7, 7].map(() => this.add.image(0, 0, 'glow').setTint(0xfff0c0).setBlendMode('ADD').setAlpha(0.42).setScale(1.3, 2.4).setDepth(890));
    }
  }

  protected override score(): number { return this.arrived ? scoreOf(this.skin, this.outcome) : 0; }
  private get outcome(): { seconds: number; hits: number; jolts: number } { return { seconds: this.clock, hits: this.hits, jolts: this.jolts }; }

  // --- Words and horns ---

  private speak(): void {
    if (this.arrived) return;
    if (this.skin === 'hall') return this.clear(sorry(this.gate)[this.talked++ % 4]);
    if (this.runner.spirit > 0.75) {
      this.said = 'Mr Gill: I heard you the first time, sir.';
      return this.tell();
    }
    this.runner.wake();
    this.said = TALK[this.talked++ % TALK.length];
    this.audio.cue('pop', { volume: 0.05 });
    this.tell();
  }

  private horn(): void {
    if (this.arrived) return;
    this.clear('In this city that means good morning.');
  }

  private clear(words: string): void {
    if (this.rest > 0) return;
    this.rest = CALL_REST;
    if (this.skin === 'road') this.audio.beep();
    else this.audio.cue('pop', { volume: 0.05 });
    const moved = this.traffic.call(this.runner.x, HIS_Y);
    this.said = moved ? words : 'Nobody in front of me who listens.';
    this.tell();
  }

  // --- Forwards ---

  update(_: number, ms: number): void {
    const dt = Math.min(0.05, ms / 1000);
    if (this.arrived) return;
    this.clock += dt;
    this.rest = Math.max(0, this.rest - dt);
    const { w, a, s, d, up, left, down, right, space } = this.keys;
    const x = Number(d.isDown || right.isDown) - Number(a.isDown || left.isDown);
    const y = Number(s.isDown || down.isDown) - Number(w.isDown || up.isDown);
    this.runner.update(dt, { x, y, push: this.skin === 'hall' && space.isDown }, this.clock);
    this.far += this.runner.speed * dt;
    this.fill();
    this.traffic.update(dt, this.runner.speed, this.clock, HIS_Y);
    this.meet();
    this.draw(x);
    this.tell();
    if (this.far >= LENGTH[this.skin]) this.arrive();
  }

  /** The next rows, just before one can see them, and none on the last metres. */
  private fill(): void {
    while (this.row * EVERY[this.skin] < this.far + 90 && this.far < LENGTH[this.skin] - 260) this.traffic.add(this.row++, -70);
  }

  private meet(): void {
    const { runner, skin } = this;
    const thing = this.traffic.meets(runner.x, HIS_Y - (skin === 'hall' ? 3 : 0), skin === 'hall' ? [5, 4] : [10, 14]);
    if (!thing) return;
    thing.met = true;
    const { does } = thing.kind;
    if (does === 'slide') {
      runner.slip();
      this.said = 'Wet. The sign came afterwards.';
      this.audio.cue('skid', { volume: 0.05 });
    } else if (does === 'shake') {
      runner.shake();
      this.jolts++;
      this.said = 'Behind me the suitcase leaves its place and comes back.';
      this.audio.play('thud');
      this.cameras.main.shake(140, 0.006);
    } else this.crash(thing.id);
    this.tell();
  }

  private crash(id: KindId): void {
    this.hits++;
    if (this.skin === 'road') this.jolts++;
    this.runner.hit();
    this.said = HITS[id] ?? '';
    this.audio.cue(this.skin === 'road' ? 'crash' : 'grunt', { volume: 0.08 });
    this.cameras.main.shake(180, 0.008);
    if (id === 'cow') this.audio.cue('moo');
  }

  private draw(x: number): void {
    const offset = this.far % STRETCH.h;
    this.tiles.forEach((tile, i) => tile.setY(Math.round(offset) + (i - 2) * STRETCH.h));
    const { runner, skin } = this;
    this.him.setX(Math.round(runner.x)).setDepth(10 + HIS_Y);
    if (skin === 'hall') {
      const frame = runner.stunned ? 3 : 3 + [1, 0, 2, 0][Math.floor(this.far / 11) % 4];
      this.him.setFrame(frame).setAngle(x * 5);
      return;
    }
    this.him.setFrame(headingFrame(-Math.PI / 2 + x * 0.16 + (runner.asleep ? Math.sin(this.clock * 1.1) * 0.2 : 0), 32)).setY(HIS_Y + Math.sin(this.clock * 31) * 0.5);
    this.beams.forEach((beam, i) => beam.setPosition(runner.x + (i ? 8 : -8), HIS_Y - 58));
    this.shade();
  }

  private shade(): void {
    const tint = mixColor(NIGHT[0], NIGHT[1], this.far / LENGTH.road);
    for (const image of [...this.tiles, this.him, ...this.traffic.things.map(({ image }) => image)]) image.setTint(tint);
  }

  private arrive(): void {
    this.arrived = true;
    this.audio.cue('quest', { volume: 0.07 });
    const score = this.score();
    this.said = this.skin === 'road' ? 'Mr Gill: Airport. I told you that I am awake.' : `Gate ${this.gate}. The lady at the desk looks at the clock, and then at my shirt.`;
    this.tell(this.skin === 'road' ? 'The airport' : `Gate ${this.gate}`, score > 60 ? 'good' : 'info');
    this.tweens.add({ targets: this.him, y: -40, duration: 900, ease: 'Quad.easeIn' });
    this.time.delayedCall(1000, () => this.finish({ finished: true, won: score > 60, score, extra: { minutes: minutesOf(this.skin, this.outcome), jolts: this.jolts } }));
  }

  private tell(shout?: string, tone: Tone = 'info'): void {
    const { runner, skin, far } = this;
    const road = skin === 'road';
    const low: Tone = runner.spirit < 0.35 ? 'bad' : 'good';
    const meters = [{ label: road ? 'Way to the airport' : 'Way to the gate', value: Math.min(1, far / LENGTH[skin]) }, { label: road ? 'Mr Gill’s eyes · E' : 'Breath', value: runner.spirit, tone: low }];
    const keys = road ? 'Left and right steer, E talks to him, Space is the horn' : 'Left and right, Space runs, E: excuse me';
    const key = JSON.stringify([Math.round(meters[0].value * 40), Math.round(runner.spirit * 20), this.said, shout, this.hits]);
    if (key === this.shown) return;
    this.shown = key;
    this.hud({ title: road ? 'The airport road, before dawn' : 'The dash', stats: [[road ? 'Bumps' : 'Apologies', String(road ? this.jolts : this.hits)]], hint: `${this.said} · ${keys}`, meters, shout, tone });
  }
}
