import type Phaser from 'phaser';
import { PLANT, plants } from '../../art/flowers.ts';
import { kindness, respectBy } from '../../life/lane.ts';
import { allow, allowed, blooming, FLOWERS, flowersOf, handsFull, pickFrom, type Kind } from '../../life/flowers.ts';
import { registerSprite } from '../../textures.ts';
import type { SimState } from '../../types.ts';
import { NEIGHBOURS } from '../gali/talk.ts';
import { onFoot } from '../leisure/kit.ts';
import type { World } from '../world.ts';
import { petals, stemTexture } from './fx.ts';
import { PLOTS, type Plot, type Watcher } from './plots.ts';

interface Planted { plot: Plot; image: Phaser.GameObjects.Image; open: boolean }

/** Frames of him with one knee and one hand down, borrowed from the day he falls off the scooter. */
const [DOWN, RISING] = [14, 15];
/** Milliseconds: down, a pull, and up again. */
const [BENT, PULLED, UP] = [230, 480, 760];
const REACH = 21;

const YES: Partial<Record<string, string>> = {
  lovely: 'One. From the back, where it needs a haircut anyway.', alok: 'Take, take! And if my brother asks, I gave you two.',
  kanta: 'One. Not the big one. The big one is for the election of the tap.', pinky: 'You can have one if I bat first. Forever.',
};
const CAUGHT: Record<Watcher, readonly string[]> = {
  guard: ['Sir! Every rose in there has a number. That was fourteen.', 'I saw nothing. Please also do not be seen by the gentleman at number 9.', 'Sir, they pay eleven thousand a month for that bush. Not me. The bush.'],
  gardener: ['No plucking! It is written there, in capitals, since 1490!', 'I turn round for one minute. One. Then at least take the one behind it.', 'My sign is not for reading, it is for obeying.'],
};
const NAME: Record<Watcher, string> = { guard: 'Mahipal Singh, guard', gardener: 'The gardener' };

/** Everything in bloom, and him with one knee in it. */
export class Plants {
  private readonly planted: Planted[];
  private seen = '';
  private clock = 0;

  constructor(private readonly world: World, private readonly picked: (kind: Kind, first: boolean) => void) {
    this.planted = PLOTS.map(plot => this.plant(plot));
    this.grow();
  }

  private plant(plot: Plot): Planted {
    const { world } = this;
    registerSprite(world.scene, plot.art, plants[plot.art]);
    const y = plot.y - (plot.hangs ?? 0);
    const image = world.scene.add.image(plot.x, y, plot.art, PLANT.open).setOrigin(0.5, 1).setDepth(plot.hangs ? plot.y - 0.5 : plot.y);
    if (!plot.hangs) world.scene.add.image(plot.x - 1, plot.y - 1, 'shadow').setDepth(3).setDisplaySize(image.width + 2, 7).setAlpha(0.6);
    world.addSpot({
      id: 'flower-' + plot.id, at: { x: plot.x, y: plot.y + (plot.hangs ? 9 : 2) }, radius: REACH, speaker: plot.owner && NEIGHBOURS[plot.owner]?.name,
      prompt: () => this.prompt(plot), use: () => this.use(plot),
    });
    return { plot, image, open: true };
  }

  private prompt(plot: Plot): string | null {
    const { state } = this.world;
    if (!onFoot(state) || !blooming(state, plot) || handsFull(state)) return null;
    const { one } = FLOWERS[plot.kind];
    return plot.owner && !allowed(state, plot.owner) ? `Ask ${NEIGHBOURS[plot.owner]!.name} for ${one}` : `Pick ${one}`;
  }

  private use(plot: Plot): void {
    const { owner } = plot;
    if (!owner || allowed(this.world.state, owner)) return this.pick(plot);
    const options = [{ id: 'ask', label: 'Ask first', icon: 'argue' as const }, { id: 'take', label: 'Take one quickly', icon: `flower-${plot.kind}` as const }];
    this.world.menu({ title: `Somebody waters this every morning. It is ${NEIGHBOURS[owner]!.name}.`, options }, id => id === 'ask' ? this.ask(plot, owner) : this.steal(plot, owner));
  }

  private ask(plot: Plot, owner: string): void {
    const { world } = this;
    world.apply(state => kindness(allow(state, owner), 'asked-' + owner, 1));
    world.speak(`"${YES[owner] ?? 'Take one. I counted them, so take one.'}"`, 3600);
    world.scene.time.delayedCall(900, () => { if (world.free) this.pick(plot); });
  }

  private steal(plot: Plot, owner: string): void {
    this.world.apply(state => respectBy(state, -1));
    this.pick(plot, () => this.world.shout('I can hear my own leaves. I know that sound.', plot, NEIGHBOURS[owner as keyof typeof NEIGHBOURS]!.name, 3400));
  }

  // --- One knee down ---

  private pick(plot: Plot, then?: () => void): void {
    const { world, world: { scene, player } } = this;
    const right = plot.x >= player.x;
    const reaching = !!plot.hangs;
    world.occupy(true);
    if (reaching) player.setFrame(3);
    else player.setFlipX(!right).setFrame(RISING);
    if (!reaching) scene.time.delayedCall(BENT, () => player.setFrame(DOWN));
    scene.time.delayedCall(PULLED, () => this.pull(plot));
    scene.time.delayedCall(UP, () => {
      if (!reaching) player.setFrame(RISING);
      scene.time.delayedCall(150, () => {
        player.setFlipX(false).setFrame(reaching ? 3 : right ? 9 : 6);
        world.occupy(false);
        this.done(plot, then);
      });
    });
  }

  private pull(plot: Plot): void {
    const { world, world: { scene, player } } = this;
    const top = plot.y - (plot.hangs ? plot.hangs + 10 : 11);
    const image = scene.add.image(plot.x, top, stemTexture(scene, plot.kind)).setDepth(Math.max(plot.y, player.y) + 1);
    world.audio.cue('pop', { volume: 0.06, rate: 1.4 });
    petals(world, plot.kind, { x: plot.x, y: top });
    scene.tweens.add({ targets: image, x: player.x + (plot.x < player.x ? -6 : 6), y: player.y - 12, duration: UP - PULLED, ease: 'Sine.easeOut', onComplete: () => image.destroy() });
  }

  private done(plot: Plot, then?: () => void): void {
    const { world } = this;
    const first = !flowersOf(world.state).known.includes(plot.kind);
    world.apply(state => pickFrom(state, plot));
    this.picked(plot.kind, first);
    if (then) then();
    else if (plot.watched) this.scold(plot, plot.watched);
  }

  private scold(plot: Plot, by: Watcher): void {
    const { day } = this.world.state;
    if (this.scolded === day * 2 + Number(by === 'guard')) return;
    this.scolded = day * 2 + Number(by === 'guard');
    const at = { x: plot.x + (plot.x > this.world.player.x ? 40 : -40), y: plot.y - 12 };
    this.world.scene.time.delayedCall(700, () => this.world.shout(CAUGHT[by][day % CAUGHT[by].length], at, NAME[by], 4200));
  }
  private scolded = -1;

  // --- What is out today ---

  private grow(): void {
    const { state } = this.world;
    const { picked } = flowersOf(state);
    for (const each of this.planted) each.open = blooming(state, each.plot);
    this.seen = this.keyOf(state, picked);
  }

  private keyOf(state: SimState, picked: Readonly<Record<string, number>>): string {
    return state.day + ':' + Object.keys(picked).length + ':' + Object.values(picked).reduce((sum, day) => sum + day, 0);
  }

  update(dt: number): void {
    const { state } = this.world;
    this.clock += dt;
    if (this.keyOf(state, flowersOf(state).picked) !== this.seen) this.grow();
    this.planted.forEach(({ image, open }, i) => {
      const gust = (this.clock * 0.9 + i * 0.7) % 3 < 0.5;
      const frame = open ? gust ? PLANT.wind : PLANT.open : PLANT.bare;
      if (Number(image.frame.name) !== frame) image.setFrame(frame);
    });
  }
}
