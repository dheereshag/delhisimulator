import type Phaser from 'phaser';
import { applyEffects } from '../../life/effects.ts';
import { nameOf, warm } from '../../life/office/people.ts';
import { tick } from '../../life/office/state.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { World } from '../world.ts';
import type { Plan } from './plan.ts';

const PUSH = 26;
const DRAG = 1.9;
const RIVAL_SPEED = 45;
/** Whoever is behind tries harder, a little. */
const CATCH_UP = 0.12;
/** A foot that comes down too soon only turns the chair. */
const RHYTHM = 0.13;
const LANE = 15;
/** First frame of a person going that way. */
const [LEFT, RIGHT] = [6, 9];

type Foot = 'left' | 'right';
const FEET: Record<string, Foot> = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };

interface Racer { chair: Phaser.GameObjects.Image; rider: Phaser.GameObjects.Image | null; speed: number; /** Pixels rolled so far, there and back. */ rolled: number }

/** Saturday, just before the end. Left foot, right foot, down the corridor, off the wall and back, and no brakes. */
export class ChairRace {
  running = false;
  private readonly world: World;
  private me!: Racer;
  private rival!: Racer;
  private plan!: Plan;
  private last: Foot | null = null;
  private since = 0;
  private clock = 0;
  private opponent = '';
  /** The rival's place at the desk, empty meanwhile. */
  private chair: Phaser.GameObjects.Image | undefined;
  private readonly heads: (id: string) => Phaser.GameObjects.Image | undefined;

  constructor(world: World, heads: (id: string) => Phaser.GameObjects.Image | undefined) {
    this.world = world;
    this.heads = heads;
  }

  start(plan: Plan, opponent: string): void {
    const { scene } = this.world;
    this.plan = plan;
    this.opponent = opponent;
    this.world.occupy(true);
    const key = scene.textures.exists('staff-' + opponent) ? 'staff-' + opponent : 'person-' + opponent;
    this.me = this.racer(0, null);
    this.rival = this.racer(-LANE, scene.add.image(0, 0, key, RIGHT).setOrigin(0.5, 1));
    scene.input.keyboard!.on('keydown', this.onKey);
    this.chair = this.heads(opponent);
    [this.last, this.since, this.clock, this.running] = [null, 0, -1.4, true];
    this.world.teleport(plan.race.x, plan.race.y);
    this.place(this.me);
    this.place(this.rival);
    this.board('Ready');
  }

  private racer(dy: number, rider: Racer['rider']): Racer {
    const { x, y } = this.plan.race;
    return { chair: this.world.scene.add.image(x, y + dy, 'racing-chair', 0).setOrigin(0.5, 1).setDepth(y + dy), rider, speed: 0, rolled: 0 };
  }

  /** Along the corridor, and after the wall the same way back. */
  private place({ chair, rider, rolled }: Racer): void {
    const { race, length } = this.plan;
    const back = rolled > length;
    const x = race.x + (back ? 2 * length - rolled : rolled);
    const y = chair.y - 5 + Math.sin(rolled / 5) * 0.8;
    const facing = back ? LEFT : RIGHT;
    chair.setX(x).setFlipX(back);
    if (rider) return void rider.setPosition(x + (back ? -2 : 2), y).setDepth(chair.y + 1).setFrame(facing);
    this.world.player.body!.reset(x + (back ? -2 : 2), y);
    this.world.player.setDepth(chair.y + 1).setFrame(facing + Math.floor(rolled / 7) % 3);
  }

  private board(shout: string): void {
    const { me, rival } = this;
    const all = 2 * this.plan.length;
    this.world.hud({ type: 'minigame', view: {
      title: 'Chair race', shout, hint: 'Left and right arrow, one after the other. To the wall and back. Too fast and the chair only turns',
      meters: [{ label: 'You', value: me.rolled / all, tone: 'gold' }, { label: nameOf(this.opponent), value: rival.rolled / all, tone: 'info' }],
    } });
  }

  update(dt: number): void {
    if (!this.running) return;
    this.chair?.setVisible(false);
    const { me, rival } = this;
    this.clock += dt;
    this.since += dt;
    if (this.clock < 0) return;
    me.speed *= Math.exp(-DRAG * dt);
    rival.speed = RIVAL_SPEED + Math.sin(this.clock * 6) * 14 + (me.rolled - rival.rolled) * CATCH_UP;
    for (const racer of [me, rival]) this.roll(racer, dt);
    this.board('Go');
    if (Math.max(me.rolled, rival.rolled) >= 2 * this.plan.length) this.finish(me.rolled >= rival.rolled);
  }

  private roll(racer: Racer, dt: number): void {
    const { length } = this.plan;
    const before = racer.rolled;
    racer.rolled = Math.min(2 * length, before + racer.speed * dt);
    this.place(racer);
    if (before > length || racer.rolled <= length) return;
    this.world.audio.play('thud');
    if (racer === this.me) this.world.scene.cameras.main.shake(80, 0.002);
  }

  private readonly onKey = ({ code, repeat }: KeyboardEvent): void => {
    const foot = FEET[code];
    if (foot && !repeat && this.running && this.clock >= 0) this.push(foot);
  };

  private push(foot: Foot): void {
    const clean = foot !== this.last && this.since > RHYTHM;
    this.me.speed = Math.max(0, this.me.speed + (clean ? PUSH : -PUSH * 0.5));
    this.world.audio.play('kick');
    [this.last, this.since] = [foot, 0];
  }

  private finish(won: boolean): void {
    const { opponent } = this;
    this.stop();
    this.world.apply((state) => {
      const later = applyEffects(advanceMinutes(state, 5), { fun: won ? 18 : 12, energy: -4 });
      return tick(warm(later, opponent, won ? 20 : 30), 'race');
    });
    this.world.audio.cue(won ? 'cheer' : 'groan');
    this.world.toast(won ? 'First by a wheel' : `${nameOf(opponent)} by a wheel`, { text: won ? 'The trophy is a stapler. It is not yours to keep.' : 'There is always next Saturday. There is always somebody’s chair.', tone: won ? 'gold' : 'info' });
  }

  private stop(): void {
    this.running = false;
    this.world.scene.input.keyboard?.off('keydown', this.onKey);
    this.world.hud({ type: 'minigame', view: null });
    for (const { chair, rider } of [this.me, this.rival]) {
      chair.destroy();
      rider?.destroy();
    }
    this.chair?.setVisible(true);
    this.world.occupy(false);
    this.world.teleport(this.world.player.x, this.plan.race.y);
  }
}
