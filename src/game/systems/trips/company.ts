import type { Neighbour } from '../../art/friends.ts';
import { remark, said, VERDICTS } from '../../life/outings/company.ts';
import { FRIENDS } from '../../life/social.ts';
import { Figure } from '../social/figure.ts';
import { Trail } from '../social/trail.ts';
import type { World } from '../world.ts';

/** Seconds before the first thing they say, and between that and the next. */
const FIRST = 7;
const NEXT = 55;
const LONG = 5600;

/** The friend who has come along: walks behind him, looks at things, and has opinions about them. */
export class Companion {
  private readonly figure: Figure;
  private wait = FIRST;

  constructor(private readonly world: World, readonly id: Neighbour) {
    const { x, y } = world.player;
    this.figure = new Figure(world, id, { x: x - 22, y: y + 3 });
    this.figure.company = new Trail(this.figure);
  }

  get name(): string { return FRIENDS[this.id]; }
  get head(): Figure['sprite'] { return this.figure.sprite; }

  update(dt: number): void {
    this.figure.update(dt);
    if (!this.world.free || (this.wait -= dt) > 0) return;
    this.wait = NEXT;
    this.comment();
  }

  /** The next of their two remarks about this place. False when they have made both. */
  comment(): boolean {
    const next = remark(this.world.state);
    if (!next) return false;
    this.world.apply(state => said(state, next.key));
    this.say(next.text);
    return true;
  }

  /** About something he has just done. */
  verdict(well: boolean): void {
    this.world.scene.time.delayedCall(1900, () => { if (this.figure.sprite.active) this.say(VERDICTS[this.id][well ? 0 : 1]); });
  }

  private say(text: string): void {
    this.world.shout(text, this.figure.sprite, this.name, LONG);
  }

  show(visible: boolean): void {
    this.figure.sprite.setVisible(visible);
  }

  destroy(): void {
    this.figure.destroy();
  }
}
