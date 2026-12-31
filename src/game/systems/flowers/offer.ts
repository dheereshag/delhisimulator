import type Phaser from 'phaser';
import { bunch } from '../../art/flowers.ts';
import { NEIGHBOURS } from '../gali/talk.ts';
import { bondOf, isWoman, livesWith } from '../../life/dating/state.ts';
import { choices, FLOWERS, flowersOf, gaveToday, worthGiving, type Kind } from '../../life/flowers.ts';
import { giveFlower, type Gift, type Person } from '../../life/flowers/giving.ts';
import { TASTES } from '../../life/flowers/people.ts';
import { colleague } from '../../life/office/people.ts';
import { FRIENDS } from '../../life/social.ts';
import { absoluteMinute } from '../../simulation.ts';
import type { MenuOption, SimState } from '../../types.ts';
import { registerSprite } from '../../textures.ts';
import type { Point, Spot, World } from '../world.ts';
import { hearts, pass, petals, stemTexture } from './fx.ts';

/** The one who asks about flowers, by scene. Whoever answers E looks here first. */
const givers = new WeakMap<Phaser.Scene, Offering>();

/** With flowers in his hand, a talk begins with the flowers. True when that is what happens now. */
export const offersFlower = (scene: Phaser.Scene, spot: Pick<Spot, 'id' | 'prompt' | 'at' | 'speaker' | 'use'>): boolean => givers.get(scene)?.begin(spot) ?? false;

/** Minutes for which "just talk" is an answer. */
const LET_BE = 90;
const HOLD = 7000;

const inCircle = (state: SimState, id: string): Person =>
  isWoman(id) && !['stranger', 'past'].includes(bondOf(state, id).stage) ? { circle: 'woman', id } : { circle: 'friend', id };

/** Who stands at a spot, going by its name. */
export function personAt(state: SimState, spotId: string): Person | null {
  if (spotId === 'dating:home') return livesWith(state) ? { circle: 'woman', id: livesWith(state)! } : null;
  const [, group, id] = spotId.match(/^(friend|gali|enclave-in|enclave|country|office|terrace|dating)[-:](.+)$/) ?? [];
  if (!id) return null;
  if (group === 'dating') return isWoman(id) ? { circle: 'woman', id } : null;
  if (id in FRIENDS) return inCircle(state, id);
  if (group === 'office') return colleague(id) ? { circle: 'office', id } : null;
  if (id in NEIGHBOURS) return { circle: 'lane', id };
  if (group === 'country') return { circle: 'country', id };
  return group.startsWith('enclave') && id in TASTES ? { circle: 'enclave', id } : null;
}

/** Handing one over: to whom, from whose hand, and what is said about it. */
export class Offering {
  private readonly talkOnly = new Map<string, number>();

  constructor(private readonly world: World) {
    givers.set(world.scene, this);
  }

  /** Never in front of something urgent: only where the prompt is an ordinary talk. */
  begin({ id, prompt, at, speaker = '', use }: Pick<Spot, 'id' | 'prompt' | 'at' | 'speaker' | 'use'>): boolean {
    const { state } = this.world;
    if (state.riding || !worthGiving(state).length) return false;
    const words = typeof prompt === 'string' ? prompt : prompt();
    const person = personAt(state, id);
    if (!person || !(words?.startsWith('Talk to ') || id === 'dating:home') || gaveToday(state, person.id)) return false;
    if (absoluteMinute(state) - (this.talkOnly.get(person.id) ?? -LET_BE) < LET_BE) return false;
    this.ask(person, at, speaker || (person.id in FRIENDS ? FRIENDS[person.id as keyof typeof FRIENDS] : words!.replace(/^Talk to /, '').replace(/ · .*/, '')), use);
    return true;
  }

  private options(): MenuOption[] {
    const { state } = this.world;
    if (flowersOf(state).tied) return [{ id: 'bunch', label: 'Give the whole bunch', icon: 'flower-bunch' }];
    return choices(state).slice(0, 5).map(({ kind }) => ({ id: kind, label: `Give ${FLOWERS[kind].one}`, icon: `flower-${kind}` }));
  }

  private ask(person: Person, at: Point, name: string, talk: () => void): void {
    const options = [...this.options(), { id: 'talk', label: 'Just talk', icon: 'argue' as const }];
    this.world.menu({ title: `${name.split(',')[0]} has seen the flowers.`, options }, id => {
      if (id !== 'talk') return this.hand(person, at, name, id as Gift);
      this.talkOnly.set(person.id, absoluteMinute(this.world.state));
      talk();
    }, { cancel: null });
  }

  /** Also for people who have no talk of their own, such as two old men on a bench. */
  hand(person: Person, at: Point, name: string, gift: Gift): void {
    const { world } = this;
    const image = this.held(gift);
    const from = { x: world.player.x + (at.x < world.player.x ? -6 : 6), y: world.player.y - 13 };
    const theirs = (): Point => ({ x: Math.round(at.x) + (from.x < at.x ? -5 : 5), y: Math.round(at.y) - 12 });
    let given = giveFlower(world.state, person, gift);
    world.occupy(true);
    world.player.setFlipX(false).setFrame(at.x < world.player.x ? 6 : 9);
    pass(world, image, from, theirs, () => {
      world.occupy(false);
      world.apply(state => (given = giveFlower(state, person, gift)).state);
      world.shout(given.words, { x: at.x, y: at.y - 24 }, name, 2600 + given.words.length * 42);
      if (!given.taken) return pass(world, image, theirs(), () => from, () => image.destroy());
      this.received(image, gift === 'bunch' ? 'rose' : gift, theirs, given.loved);
    });
  }

  private held(gift: Gift): Phaser.GameObjects.Image {
    const { scene, player, state } = this.world;
    let key: string;
    if (gift === 'bunch') {
      const kinds = flowersOf(state).bunch.map(({ kind }) => kind);
      key = ['bunch', ...kinds.slice(-5), 0, 1].join('-');
      registerSprite(scene, key, bunch(kinds.slice(-5), false, true));
    } else key = stemTexture(scene, gift);
    return scene.add.image(player.x, player.y - 13, key).setDepth(player.y + 30);
  }

  /** It stays in their hand for a while, wherever they go with it. */
  private received(image: Phaser.GameObjects.Image, kind: Kind, at: () => Point, loved: boolean): void {
    const { world, world: { scene } } = this;
    world.audio.cue('pop', { volume: 0.1, rate: loved ? 1.3 : 1 });
    if (loved) world.audio.cue('sparkler', { volume: 0.02, rate: 1.6 });
    petals(world, kind, at(), loved ? 6 : 3);
    if (loved) hearts(world, { x: at().x, y: at().y + 12 });
    const held = { t: 0 };
    scene.tweens.add({ targets: held, t: 1, duration: HOLD, onUpdate: () => image.setPosition(at().x, at().y).setDepth(at().y + 13), onComplete: () => image.destroy() });
  }
}
