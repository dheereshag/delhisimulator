import type Phaser from 'phaser';
import { roomsOf } from '../../art/homes/plan.ts';
import { little, littleKey } from '../../art/dating/little.ts';
import { clothesFor } from '../../art/dating/wardrobe.ts';
import { athome, hisTurn, homeLine, isFriend, maySpend, PASTIME_IDS, PASTIMES, washUp, type PastimeId } from '../../life/dating/home.ts';
import { womanOf } from '../../life/dating/people.ts';
import { bondOf, livesWith, type WomanId } from '../../life/dating/state.ts';
import { homeOf, isForSale } from '../../life/property.ts';
import { registerSprite } from '../../textures.ts';
import type { SimState } from '../../types.ts';
import { inside } from '../property/shell.ts';
import { castOf } from '../social/cast.ts';
import type { Point, Spot, World } from '../world.ts';
import { goHome, stayIn } from './evenings.ts';

/** In Room 11 there is only one place where two people do not stand on each other. */
const IN_THE_ROOM: Point = { x: 118, y: 132 };

function corner(state: SimState): Point | null {
  const { id } = homeOf(state);
  if (id === 'room') return IN_THE_ROOM;
  if (!isForSale(id)) return null;
  const { x, w } = roomsOf(id).kitchen;
  return inside(id, x + w / 2, 34);
}

/** Whoever lives with him, in the kitchen, with the washing up behind her. */
export class Twosome {
  private image: Phaser.GameObjects.Image | null = null;
  private spot: Spot | null = null;
  private giveBack?: () => void;
  private key = '';

  constructor(private readonly world: World) {}

  update(): void {
    const { state } = this.world;
    const who = livesWith(state);
    const at = who && athome(state, who) ? corner(state) : null;
    const key = at ? `${who}@${at.x},${at.y},${state.day}` : '';
    if (key === this.key) return;
    this.key = key;
    this.leave();
    if (at && who) this.stand(who, at);
  }

  private stand(who: WomanId, at: Point): void {
    this.giveBack = isFriend(who) ? castOf(this.world)?.lend(who) : undefined;
    const { scene, state } = this.world;
    const clothes = clothesFor(who, 'out', state.day);
    registerSprite(scene, littleKey(who, clothes), little(who, clothes));
    this.image = scene.add.image(at.x, at.y, littleKey(who, clothes), 0).setOrigin(0.5, 1).setDepth(at.y).setName('dating-home');
    this.world.shadow(this.image, true);
    this.spot = this.world.addSpot({ id: 'dating:home', prompt: () => womanOf(who).name, radius: 26, at: this.image, speaker: womanOf(who).name, use: () => this.ask(who) });
  }

  private ask(who: WomanId): void {
    const { world } = this;
    const { state } = world;
    const plates = hisTurn(state);
    const free = maySpend(state);
    const says = bondOf(state, who).quarrel ? 'I am not talking to you. Ask me why, in the message.' : homeLine(state, who);
    world.menu({ title: says, options: [
      ...(plates ? [{ id: 'wash', label: `Wash up · ${plates} ${plates === 1 ? 'pan is' : 'pans are'} yours · 8 min` }] : []),
      ...(free && !bondOf(state, who).quarrel ? PASTIME_IDS.map(id => ({ id, label: `${PASTIMES[id].name} · ${PASTIMES[id].minutes} min · +${PASTIMES[id].fun} fun` })) : []),
    ] }, id => {
      if (id !== 'wash') return stayIn(world, who, id as PastimeId);
      world.audio.cue('splash');
      goHome(world, next => washUp(next, who), () => world.speak('The pan is clean. I would like that noted.'));
    }, { cancel: 'Just passing', from: { at: this.image!, speaker: womanOf(who).name } });
  }

  private leave(): void {
    this.giveBack?.();
    this.giveBack = undefined;
    this.destroy();
  }

  destroy(): void {
    if (this.spot) this.world.removeSpot(this.spot);
    this.image?.destroy();
    this.spot = null;
    this.image = null;
  }
}
