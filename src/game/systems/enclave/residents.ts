import type Phaser from 'phaser';
import { place } from '../../art/enclave/plan.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { Spot, World } from '../world.ts';
import { CAST, GARDENER, postOf, type Post } from './cast.ts';
import { ENCLAVE_ATLAS, Figure } from './figure.ts';
import type { Who } from './stories/types.ts';
import type { Talk } from './talk.ts';

const PACE = 34;
/** Nobody walks further than this to be where the clock says. */
const STROLL = 90;
const NOTICE = 46;

interface Resident { who: Who; figure: Figure; post: Post | null; spot: Spot; mark: Phaser.GameObjects.Image }

/** They can be talked to through the window of a car, which is where a good part of their day goes. */
const WINDOW: readonly Who[] = ['mahipal', 'bashir'];

/** Everybody with a name who is outdoors. */
export class Residents {
  private readonly all: Resident[];
  private readonly gardener: Figure;
  private clock = 0;
  /** Those who are out for a drive. */
  private readonly away = new Set<Who>();

  constructor(private readonly world: World, private readonly talk: Talk) {
    this.all = (Object.keys(CAST) as Who[]).filter(who => CAST[who].posts).map(who => this.settleIn(who));
    this.gardener = new Figure(world, 'gardener', place(GARDENER[0]));
    this.settle(true);
  }

  private settleIn(who: Who): Resident {
    const { world } = this;
    const { name, posts } = CAST[who];
    const figure = new Figure(world, who, place(posts![0])).show(false);
    const use = (): void => {
      figure.lookAt(world.player);
      this.talk.to(who, { name, at: figure.at });
    };
    const spot = world.addSpot({ id: 'enclave-' + who, radius: WINDOW.includes(who) ? 34 : 22, riding: WINDOW.includes(who), at: figure.at, speaker: name, use, prompt: () => figure.at.visible && !figure.walking && !this.talk.hands.busy ? `Talk to ${name.split(',')[0]}` : null });
    const mark = world.scene.add.image(0, 0, ENCLAVE_ATLAS, 'mark:0').setOrigin(0.5, 1).setDepth(DEPTH_AIR + 1).setVisible(false);
    return { who, figure, post: null, spot, mark };
  }

  find(who: string): Phaser.GameObjects.Image | null {
    const found = this.all.find(each => each.who === who);
    return found?.figure.at.visible ? found.figure.at : null;
  }

  settle(jumped: boolean): void {
    const { state } = this.world;
    for (const each of this.all) {
      const post = this.away.has(each.who) ? null : postOf(CAST[each.who].posts, state);
      if (post !== each.post) this.move(each, post, jumped);
    }
    this.mark();
    const post = postOf(GARDENER, state);
    this.gardener.show(!!post);
    if (post) this.gardener.put(place(post)).stand(post.pose ?? null);
  }

  send(who: Who, away: boolean): void {
    if (away) this.away.add(who);
    else this.away.delete(who);
    this.settle(true);
  }

  /** Over whoever owes him a conversation. */
  mark(): void {
    for (const { mark, post, who } of this.all) mark.setVisible(!!post && this.talk.waiting(who));
  }

  private move(each: Resident, post: Post | null, jumped: boolean): void {
    const { figure } = each;
    const near = each.post && post && Math.hypot(post.x - figure.here.x, post.y - figure.here.y) < STROLL;
    each.post = post;
    figure.show(!!post);
    if (!post) return;
    const arrive = (): void => { figure.stand(post.pose ?? null, post.face ?? 'down'); };
    if (near && !jumped) figure.go([post], PACE, arrive);
    else {
      figure.put(place(post));
      arrive();
    }
  }

  update(dt: number): void {
    this.clock += dt;
    const bob = Math.floor(this.clock * 2) % 2;
    const { player } = this.world;
    for (const { figure, mark, post } of this.all) {
      if (!post) continue;
      figure.update(dt);
      if (Math.hypot(player.x - figure.at.x, player.y - figure.at.y) < NOTICE) figure.lookAt(player);
      if (mark.visible) mark.setFrame('mark:' + bob).setPosition(figure.at.x, figure.at.y - 25);
    }
  }
}
