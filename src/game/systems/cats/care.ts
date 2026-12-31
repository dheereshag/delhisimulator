import type Phaser from 'phaser';
import { catThings } from '../../art/cats.ts';
import { canFeed, catKnown, feedCat, fedToday, FOODS, housemate, mayMoveIn, mayStroke, meetCat, moveIn, moveOut, profile, strokeCat, strokedToday, type CatId, type Food } from '../../life/cats.ts';
import { rupees } from '../../format.ts';
import { registerSprite } from '../../textures.ts';
import type { MenuOption } from '../../types.ts';
import { hearts } from '../flowers/fx.ts';
import { onFoot } from '../leisure/kit.ts';
import type { World } from '../world.ts';
import type { Cat } from './cat.ts';

/** Seconds of stroking, and of eating. */
const STROKES = 1.9;
const EATS = 5.5;
const [DOWN, RISING] = [14, 15];
const SAUCER = 11;

/** Whoever is near enough, as something that can be stroked, fed and taken home. */
export interface Company {
  cat: Cat;
  /** It stops whatever it was doing while he is busy with it. */
  hold: (busy: boolean) => void;
  after: () => void;
}

/** What he does for a cat, and what the cat does about that. */
export class Care {
  /** Told him once today that a hand is too early. */
  private readonly refused = new Map<CatId, number>();
  /** Everybody within smelling distance. */
  onFood: (cat: Cat) => void = () => {};

  constructor(private readonly world: World) {
    for (const [key, sprite] of Object.entries(catThings)) registerSprite(world.scene, key, sprite);
  }

  prompt(id: CatId): string | null {
    const { state } = this.world;
    if (!onFoot(state)) return null;
    const { name } = profile(id);
    if (!catKnown(state, id).metOn) return 'Say hello to the cat';
    if (mayStroke(state, id) && !strokedToday(state, id)) return `Stroke ${name}`;
    if (!mayStroke(state, id) && this.refused.get(id) !== state.day) return `Hold a hand out to ${name}`;
    if (!fedToday(state, id)) return `Something for ${name}`;
    if (housemate(state) === id) return `Talk things over with ${name}`;
    return mayMoveIn(state, id) ? `Ask ${name} to move in` : null;
  }

  use(id: CatId, company: Company): void {
    const { state } = this.world;
    if (!catKnown(state, id).metOn) return this.meet(id, company);
    if (mayStroke(state, id) && !strokedToday(state, id)) return this.stroke(id, company);
    if (!mayStroke(state, id) && this.refused.get(id) !== state.day) return this.refuse(id, company);
    this.ask(id, company);
  }

  // --- First things first ---

  private meet(id: CatId, company: Company): void {
    const { world } = this;
    const { name, about } = profile(id);
    world.apply(state => meetCat(state, id));
    world.audio.cue('meow', { volume: 0.12, rate: this.voice(id) });
    world.toast(name, { text: about + '.', icon: 'cat-paw' });
    if (mayStroke(world.state, id)) this.stroke(id, company);
    else this.refuse(id, company);
  }

  /** Big cats speak low. */
  private voice(id: CatId): number { return { auditor: 0.95, halfpast: 1.1, custard: 0.9, tax: 1.05, matinee: 1.15, umbrella: 1, button: 1.35, postmaster: 0.72 }[id]; }

  private stroke(id: CatId, company: Company): void {
    const { world, world: { scene, player } } = this;
    const { cat } = company;
    const { strokes } = profile(id);
    const line = strokes[catKnown(world.state, id).trust % strokes.length];
    this.kneel(company);
    cat.look(player);
    cat.hold(cat.lift > 0 ? 'blink' : 'rub');
    world.audio.cue('purr', { volume: 0.16, rate: this.voice(id) });
    hearts(world, { x: cat.x, y: cat.y - cat.lift + 10 });
    scene.time.delayedCall(STROKES * 1000, () => {
      this.rise(company);
      world.apply(state => strokeCat(state, id));
      world.float('Fun +3', 'good', cat);
      world.speak(line, 3800);
      company.after();
    });
  }

  private refuse(id: CatId, { cat, hold }: Company): void {
    const { world } = this;
    this.refused.set(id, world.state.day);
    hold(true);
    cat.look(world.player);
    cat.hold('crouch');
    world.speak(`${profile(id).refuses} Food might help.`, 4400);
    world.scene.time.delayedCall(1800, () => hold(false));
  }

  private kneel({ cat, hold }: Company): void {
    const { player } = this.world;
    hold(true);
    this.world.occupy(true);
    player.setFlipX(cat.x < player.x).setFrame(RISING);
    if (cat.lift < 6) this.world.scene.time.delayedCall(180, () => player.setFrame(DOWN));
    else player.setFlipX(false).setFrame(cat.x < player.x ? 6 : 9);
  }

  private rise({ cat, hold }: Company): void {
    this.world.player.setFlipX(false).setFrame(cat.x < this.world.player.x ? 6 : 9);
    this.world.occupy(false);
    hold(false);
  }

  // --- A saucer, a fish, a room ---

  private ask(id: CatId, company: Company): void {
    const { state } = this.world;
    const { name, he } = profile(id);
    const food = (Object.keys(FOODS) as Food[]).map((id_): MenuOption => ({
      id: id_, label: `${FOODS[id_].name} · ${rupees(FOODS[id_].price)} · ${FOODS[id_].minutes} min`, icon: `cat-${id_}`, disabled: !canFeed(state, id, id_),
    }));
    const lives = housemate(state) === id;
    const options = [
      ...(fedToday(state, id) ? [] : food),
      ...(mayMoveIn(state, id) ? [{ id: 'in', label: `Leave the door open for ${he ? 'him' : 'her'}`, icon: 'heart' as const }] : []),
      ...(lives ? [{ id: 'out', label: `Back to the street with ${he ? 'him' : 'her'}`, icon: 'cat-paw' as const }] : []),
    ];
    const title = lives ? `${name} has opinions about dinner, the bed, and who pays for which.` : mayMoveIn(state, id) ? `${name} has walked me to the corner three times now.` : `${name} looks at the nearest stall, and then at me.`;
    this.world.menu({ title, options }, choice => choice === 'in' ? this.takeIn(id, company) : choice === 'out' ? this.letGo(id) : this.feed(id, choice as Food, company));
  }

  private feed(id: CatId, food: Food, company: Company): void {
    const { world } = this;
    const { cat } = company;
    company.hold(true);
    world.occupy(true);
    world.pass(state => feedCat(state, id, food), () => {
      world.occupy(false);
      const plate = this.serve(food, cat);
      cat.stop();
      cat.hold('eat');
      world.audio.cue('slurp', { volume: 0.05, rate: 1.5 });
      world.speak(profile(id).fed, 4200);
      this.onFood(cat);
      world.scene.time.delayedCall(EATS * 1000, () => this.finish(plate, company));
    });
  }

  private serve(food: Food, cat: Cat): Phaser.GameObjects.Image {
    const { scene, player } = this.world;
    const side = player.x < cat.x ? -1 : 1;
    const plate = scene.add.image(cat.x + side * SAUCER, cat.y - cat.lift + 1, 'cat-' + food, 0).setOrigin(0.5, 1).setDepth(cat.image.depth + 0.5);
    cat.look(plate);
    [1, 2].forEach(frame => scene.time.delayedCall(EATS * 330 * frame, () => plate.setFrame(frame)));
    return plate;
  }

  private finish(plate: Phaser.GameObjects.Image, { cat, hold, after }: Company): void {
    const { scene } = this.world;
    cat.hold('wash');
    scene.tweens.add({ targets: plate, alpha: 0, delay: 9000, duration: 800, onComplete: () => plate.destroy() });
    scene.time.delayedCall(2600, () => { hold(false); after(); });
  }

  private takeIn(id: CatId, company: Company): void {
    const { world } = this;
    const { name, he } = profile(id);
    world.apply(state => moveIn(state, id));
    world.audio.cue('quest');
    world.audio.cue('purr', { volume: 0.16 });
    hearts(world, company.cat);
    world.toast(`${name} has moved in`, { text: `${he ? 'He' : 'She'} went ahead. The bed is taken.`, tone: 'gold', icon: 'cat-paw' });
  }

  private letGo(id: CatId): void {
    const { name, he } = profile(id);
    this.world.apply(moveOut);
    this.world.toast(`${name} is back in ${he ? 'his' : 'her'} own street`, { text: 'Nobody was thrown out. It is more of a transfer.', icon: 'cat-paw' });
  }
}
