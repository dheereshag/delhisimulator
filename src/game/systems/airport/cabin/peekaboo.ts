import { applyEffects } from '../../../life/effects.ts';
import type { Aboard, Beat } from './beat.ts';

const TURNS = 7;
const SHOWN = 1.15;
const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];

/** Zoya, five, looks out from the left or the right of his seat. He has to be there first. */
export class Peekaboo implements Beat {
  private turn = 0;
  private good = 0;
  private side: -1 | 1 = 1;
  private clock = 1.8;
  private out = false;
  private over = false;
  private readonly home: { x: number; y: number };
  private readonly listen = (event: KeyboardEvent): void => this.press(event);

  constructor(private readonly aboard: Aboard, private readonly done: () => void) {
    const { world, child } = aboard;
    this.home = { x: child.image.x, y: child.image.y };
    world.shout('Boo.', child, 'Somebody behind you', 1500);
    world.speak('A foot in my back, and then a whisper. Left or right, on the side on which she looks out.', 3000);
    this.clock = 2.8;
    world.scene.input.keyboard!.on('keydown', this.listen);
  }

  private press({ code, repeat }: KeyboardEvent): void {
    if (this.over || repeat || !this.out) return;
    const side = LEFT.includes(code) ? -1 : RIGHT.includes(code) ? 1 : 0;
    if (side) this.found(side === this.side);
  }

  private found(right: boolean): void {
    const { world, child } = this.aboard;
    if (right) this.good++;
    world.audio.cue(right ? 'pop' : 'tick', { volume: 0.08, rate: 1 + this.good * 0.08 });
    if (right) world.float(['ha', 'haha', 'again', 'hahaha'][this.good % 4], 'good', child);
    this.hide();
  }

  private hide(): void {
    const { child } = this.aboard;
    this.out = false;
    this.turn++;
    this.clock = 0.35 + Math.random() * 0.7;
    child.image.setPosition(this.home.x, this.home.y);
    if (this.turn >= TURNS) this.end();
  }

  update(dt: number): void {
    if (this.over) return;
    this.clock -= dt;
    if (this.clock > 0) return;
    if (this.out) return this.found(false);
    this.side = Math.random() < 0.5 ? -1 : 1;
    this.out = true;
    this.clock = Math.max(0.55, SHOWN - this.turn * 0.09);
    this.aboard.child.face(this.side < 0 ? 'right' : 'left').image.setPosition(this.home.x + this.side * 14, this.home.y + 6);
  }

  private end(): void {
    const { world, child } = this.aboard;
    const friends = this.good >= 4;
    this.destroy();
    world.apply(state => applyEffects(state, friends ? { fun: 8, xp: { charm: 6 } } : { fun: 2, energy: -4 }));
    world.scene.time.delayedCall(500, () => {
      world.shout(friends ? 'Mummy, he is not a grown-up. He is only tall.' : 'You are not good at this. We will practise. We have six hours.', child, 'Zoya, five', 3600);
      world.scene.time.delayedCall(3200, this.done);
    });
  }

  destroy(): void {
    if (this.over) return;
    this.over = true;
    this.aboard.child.face('down').image.setPosition(this.home.x, this.home.y);
    this.aboard.world.scene.input.keyboard!.off('keydown', this.listen);
  }
}
