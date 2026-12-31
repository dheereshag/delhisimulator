import type Phaser from 'phaser';
import { terraceProps } from '../../art/terrace/props.ts';
import { applyEffects } from '../../life/effects.ts';
import { letFly, patchTerrace, recovered, terraceOf } from '../../life/rooftop.ts';
import { registerSprite } from '../../textures.ts';
import { skyAt } from '../../weather.ts';
import type { World } from '../world.ts';
import { CAT, DISH, PICKLES } from './lines.ts';
import type { Part } from './part.ts';
import { at, DAMP, PLAN } from './spots.ts';
import { put } from './stage.ts';

const next = (lines: readonly string[], index: number): string => lines[index % lines.length];

/** The dish, the pickles, the cat and the shoebox: things one does on the way to something else. */
export class Corners implements Part {
  private readonly world: World;
  private readonly dish: Phaser.GameObjects.Image;
  private readonly cat: Phaser.GameObjects.Image;
  private readonly box: Phaser.GameObjects.Image;
  private readonly patient: Phaser.GameObjects.Image;
  private turns = 0;
  private sniffs = 0;
  private pats = 0;
  private awake = 0;
  private age = 0;
  private leaving = 0;

  constructor(world: World) {
    this.world = world;
    this.dish = put(world, 'dish-1', PLAN.dish);
    for (const turn of ['dish-0', 'dish-2'] as const) registerSprite(world.scene, 'terrace-' + turn, terraceProps[turn]);
    this.cat = put(world, 'cat', PLAN.cat, 'fleeting');
    this.box = put(world, 'shoebox', PLAN.shoebox, 'fleeting').setVisible(false);
    this.patient = put(world, 'roof-pigeon', PLAN.shoebox, false).setVisible(false);
    put(world, 'jars', PLAN.jars);
    this.spots();
    this.time();
  }

  private spots(): void {
    const { world } = this;
    const add = (id: string, prompt: string | (() => string | null), { x, y }: { x: number; y: number }, radius: number, use: () => void): void => {
      world.addSpot({ id: 'terrace-' + id, prompt, at: at(x, y), radius, use });
    };
    add('dish', 'Turn the dish', { x: PLAN.dish.x + 6, y: PLAN.dish.y + 4 }, 22, () => this.turnDish());
    add('jars', 'Look at the pickles', { x: PLAN.jars.x, y: PLAN.jars.y + 6 }, 18, () => world.speak(next(PICKLES, this.sniffs++), 3000));
    add('cat', () => this.cat.visible ? 'Pet the cat' : null, PLAN.cat, 18, () => this.pet());
    add('box', () => this.boxPrompt(), { x: PLAN.shoebox.x, y: PLAN.shoebox.y + 5 }, 22, () => this.openBox());
  }

  /** Two floors down somebody is watching a serial, or trying to. */
  private turnDish(): void {
    const { world } = this;
    const { dishOn } = terraceOf(world.state);
    this.turns++;
    this.dish.setTexture(['terrace-dish-0', 'terrace-dish-1', 'terrace-dish-2'][this.turns % 3]);
    world.audio.cue('clank', { volume: 0.06, rate: 1.3 });
    const settled = this.turns % DISH.length === 0;
    world.shout(next(DISH, this.turns - 1), at(PLAN.stairs.x - 18, PLAN.stairs.y - 14), 'Aunty, from below', 2600);
    if (!settled || dishOn === world.state.day) return;
    world.apply(state => patchTerrace(applyEffects(state, { friends: { aunty: 14 }, fun: 3 }), { dishOn: state.day }));
    world.toast('The picture is back', { text: 'Aunty will remember this until the next cloud.', tone: 'good', icon: 'terrace' });
  }

  private pet(): void {
    const { world } = this;
    this.awake = 3;
    world.speak(next(CAT, this.pats++), 2600);
    if (terraceOf(world.state).catOn === world.state.day) return;
    world.apply(state => patchTerrace(applyEffects(state, { fun: 4, stats: { petted: 1 } }), { catOn: state.day }));
    world.float('+4 fun', 'good', this.cat);
  }

  // --- The one in the shoebox ---

  private boxPrompt(): string | null {
    if (!terraceOf(this.world.state).guest || this.leaving) return null;
    return recovered(this.world.state) ? 'Open the shoebox' : 'Look into the shoebox';
  }

  private openBox(): void {
    const { world } = this;
    if (!recovered(world.state)) return world.speak('Asleep in my old towel. Water, grain, no visitors. Tomorrow.', 3000);
    this.leaving = 0.01;
    this.box.setFrame(0);
    this.patient.setVisible(true);
    world.audio.cue('wings', { volume: 0.25 });
    world.apply(letFly);
    world.float('+14 fun', 'good', this.box);
    world.speak('Once round the tank, once over me, and gone. It did not look back. Good.', 5200);
  }

  private flyOff(dt: number): void {
    this.leaving += dt;
    const angle = this.leaving * 2.4;
    const { x, y } = at(PLAN.shoebox.x, PLAN.shoebox.y);
    const reach = 18 + this.leaving * 22;
    this.patient.setPosition(Math.round(x + Math.sin(angle) * reach), Math.round(y - this.leaving * 34 + Math.cos(angle) * 9))
      .setFrame(3 + Math.floor(this.leaving * 12) % 2).setFlipX(Math.cos(angle) < 0).setDepth(at(0, 300).y + 1);
    if (this.leaving < 6) return;
    this.leaving = 0;
    this.patient.setVisible(false);
  }

  time(): void {
    const { guest } = terraceOf(this.world.state);
    this.box.setVisible(guest > 0).setFrame(1);
    // He has a place for bad weather. Nobody has been told where.
    const { day, minuteOfDay } = this.world.state;
    this.cat.setVisible(skyAt(day, minuteOfDay).rain < DAMP);
  }

  update(dt: number): void {
    this.age += dt;
    this.awake -= dt;
    this.cat.setFrame(this.awake > 0 ? 2 : Math.floor(this.age / 1.6) % 2);
    if (this.leaving) this.flyOff(dt);
  }
}
