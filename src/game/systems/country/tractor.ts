import { place, SPOTS } from '../../art/country/plan.ts';
import { applyEffects } from '../../life/effects.ts';
import { CROP_IDS, did, didToday, farmOf, leased, patchFarm } from '../../life/farm.ts';
import { inStore } from '../../life/farm/crops.ts';
import type { MenuOption } from '../../types.ts';
import type { Point } from '../world.ts';
import { spot, type Land, type Part } from './land.ts';
import { PIECES } from './painter.ts';
import { drawRig, driving, type Rig } from './work/drive.ts';
import { loading } from './work/load.ts';

const HOME: Rig = { x: 452, y: 722, heading: 0, behind: { x: 396, y: 722, heading: 0 }, loaded: false };
const NEAR_SCALE = 74;
/** Pixels that make it an outing. Getting on and off again is only exercise. */
const OUTING = 500;
/** What a hole does to a leaning pile, against a straight one. */
const [LEANS, STANDS] = [0.62, 0.1];

/** Queenie, 1993, one owner, several opinions. */
export class Tractor implements Part {
  rig: Rig = structuredClone(HOME);
  readonly engine: Phaser.GameObjects.Image;
  readonly trolley: Phaser.GameObjects.Image;
  private readonly at: Point;
  private wall: Phaser.Physics.Arcade.StaticBody | null = null;
  private steady = 1;
  private shaken = 0;
  private day: number;

  constructor(private readonly land: Land) {
    const { world } = land;
    this.day = world.state.day;
    const image = (): Phaser.GameObjects.Image => world.scene.add.image(0, 0, 'country-queenie-alone', 0);
    [this.engine, this.trolley] = [image(), image()];
    this.at = spot(land, 'queenie', this.rig, 32, () => world.state.riding || world.state.pushing ? null : leased(world.state) ? 'Queenie' : 'Look at the tractor', () => this.use()).at;
    this.settle();
  }

  private settle(): void {
    drawRig(this, false);
    Object.assign(this.at, place(this.rig));
    this.clear();
    const { x, y } = this.at;
    this.wall = this.land.world.addWall([x - 13, y - 5, 26, 10]);
  }

  /** She is on her way, so nothing solid stands where she stood. */
  private clear(): void {
    if (this.wall) this.land.world.removeWall(this.wall);
    this.wall = null;
  }

  /** Out in the field with the plough, or back again. */
  borrow(away: boolean): void {
    this.engine.setVisible(!away);
    this.clear();
    if (!away) this.settle();
  }

  /** The pile is standing next to the scale. */
  get atScale(): boolean {
    return this.rig.loaded && Math.hypot(this.rig.x - SPOTS.scale.x, this.rig.y - SPOTS.scale.y) < NEAR_SCALE;
  }

  /** Everything has been sold, or carried back. */
  unload(): void {
    this.rig.loaded = false;
    this.settle();
  }

  private use(): void {
    const { world } = this.land;
    if (!leased(world.state)) return world.speak('Somebody has painted QUEENIE on the bonnet, by hand, and then a crown. She is not mine to start.', 3800);
    const home = Math.hypot(this.rig.x - HOME.x, this.rig.y - HOME.y) < 90;
    const sacks = inStore(world.state);
    const options: MenuOption[] = [{ id: 'tractor', label: this.rig.loaded ? 'Drive on to the farm market' : 'Take her for a drive' }];
    if (home && sacks && !this.rig.loaded) options.unshift({ id: 'sacks', label: `Load the trolley · ${sacks} sacks` });
    if (this.rig.loaded) options.push({ id: 'home', label: 'Send the sacks back to the shed' });
    world.menu({ title: 'Queenie. She starts on the third try, out of principle.', options }, id => {
      if (id === 'sacks') return this.load(sacks);
      if (id === 'home') return this.sendHome();
      this.drive();
    });
  }

  private load(sacks: number): void {
    const { works, world } = this.land;
    this.rig = structuredClone(HOME);
    this.settle();
    this.trolley.setTexture('country-trolley', 0).setVisible(true);
    works.start(loading(world, this.rig.behind, sacks, steady => {
      [this.steady, this.rig.loaded] = [steady, true];
      this.settle();
      world.speak(steady > 0.75 ? 'It stands like a building. Better than some buildings.' : 'It leans. So do most things around here, and they are still up.', 3400);
      world.scene.time.delayedCall(900, () => this.drive());
    }));
    this.trolley.setVisible(true);
  }

  private drive(): void {
    const { works, world } = this.land;
    if (works.busy || world.state.riding || world.state.pushing) return;
    world.player.setVisible(false);
    this.clear();
    world.audio.play('engineStart');
    works.start(driving(world, {
      rig: this.rig, engine: this.engine, trolley: this.trolley, sacks: () => inStore(world.state), jolt: hard => this.jolt(hard),
      done: driven => {
        this.settle();
        if (driven > OUTING && !didToday(world.state, 'queenie')) world.apply(state => did(applyEffects(state, { fun: 6, xp: { riding: 6 } }), 'queenie'));
        if (this.atScale) world.speak('Right next to the scale. As if I had meant it.', 2600);
      },
    }));
  }

  private jolt(hard: number): void {
    const { world } = this.land;
    if (!this.rig.loaded || (this.shaken += hard * (LEANS - (LEANS - STANDS) * this.steady)) < 1) return;
    this.shaken = 0;
    const { store } = farmOf(world.state);
    const crop = CROP_IDS.find(id => (store[id] ?? 0) > 0);
    if (!crop || inStore(world.state) < 2) return;
    world.apply(state => patchFarm(state, { store: { ...farmOf(state).store, [crop]: farmOf(state).store[crop]! - 1 } }));
    this.dropSack();
  }

  private dropSack(): void {
    const { scene } = this.land.world;
    const { x, y } = place(this.rig.behind);
    const sack = scene.add.image(x, y - 16, PIECES, 'sack:0').setOrigin(0.5, 1).setDepth(y + 1);
    scene.tweens.add({ targets: sack, x: x + 18, y: y + 14, angle: 120, duration: 420, ease: 'Bounce.easeOut' });
    scene.tweens.add({ targets: sack, alpha: 0, delay: 9000, duration: 800, onComplete: () => sack.destroy() });
    this.land.world.float('A sack has got off', 'bad');
  }

  private sendHome(): void {
    this.rig = structuredClone(HOME);
    this.settle();
    this.land.world.speak('Dharampal’s nephew drives her back. He is eleven and better at it.', 3200);
  }

  /** In the morning she is always back in the yard, whoever left her where. */
  refresh(): void {
    const { state } = this.land.world;
    if (this.land.works.busy) return;
    if (state.day !== this.day) {
      this.day = state.day;
      this.rig = structuredClone(HOME);
    }
    if (this.rig.loaded && !inStore(state)) this.rig.loaded = false;
    this.settle();
  }

  inTheWay(): Point[] { return [place(this.rig)]; }

  destroy(): void { this.clear(); }
}
