import { elsewhere } from '../missions/elsewhere.ts';
import type { World } from '../world.ts';
import { CAST, postOf, type Post, type Who } from './cast.ts';
import { Figure } from './figure.ts';
import type { Talk } from './talk.ts';

const REACH = 24;
/** Close enough to look up from the cards. */
const NOTICE = 44;
/** Further than this from the picture nobody walks; they are simply there when he comes. */
const MARGIN = 60;
const MARK = 0.5;

/** `post` is where they were last sent. Undefined when somebody has led them away from it. */
interface Resident { figure: Figure; post: Post | null | undefined }

/** Everybody with a place to be, going there. */
export class Folk {
  private readonly residents: Resident[];
  private readonly marks = new Map<Who, Phaser.GameObjects.Image>();
  private lookIn = 0;
  private clock = 0;
  /** People who are busy with him and have forgotten the time. */
  private readonly borrowed = new Set<Who>();

  constructor(private readonly world: World, private readonly talk: Talk) {
    this.residents = (Object.keys(CAST) as Who[]).map(who => this.move(who));
    this.settle();
  }

  private move(who: Who): Resident {
    const figure = new Figure(this.world, who, { x: 0, y: 0 });
    figure.show(false);
    const resident: Resident = { figure, post: null };
    this.world.addSpot({
      id: 'country-' + who, at: figure.image, radius: REACH, speaker: CAST[who].name,
      prompt: () => figure.visible && !this.borrowed.has(who) ? `Talk to ${CAST[who].name.replace(/^A /, 'a ').replace(/^The /, 'the ')}` : null,
      use: () => {
        // Whoever was on the way somewhere sets out again after the talk.
        if (figure.walking) resident.post = undefined;
        figure.stop().lookAt(this.world.player);
        this.talk.to(figure);
      },
    });
    return resident;
  }

  find(who: Who): Figure { return this.residents.find(({ figure }) => figure.who === who)!.figure; }

  /** Takes somebody out of their day until they are given back. */
  borrow(who: Who): Figure {
    this.borrowed.add(who);
    return this.find(who).show(true);
  }
  giveBack(who: Who): void {
    this.borrowed.delete(who);
    this.lookIn = 0;
    this.residents.find(({ figure }) => figure.who === who)!.post = undefined;
  }

  private postOf(who: Who): Post | null {
    return elsewhere(this.world, who) ? null : postOf(this.world.state, who);
  }

  /** Everybody straight to where the hour says, as after a night or a bus ride. */
  settle(): void {
    for (const resident of this.residents) {
      const { figure } = resident;
      if (this.borrowed.has(figure.who as Who)) continue;
      resident.post = this.postOf(figure.who as Who);
      if (resident.post) figure.put(resident.post);
      this.arrived(resident);
    }
  }

  private arrived({ figure, post }: Resident): void {
    figure.show(!!post);
    if (post) figure.stand(post.pose ?? null, post.face ?? 'down');
  }

  private inPicture({ x, y }: { x: number; y: number }): boolean {
    const view = this.world.scene.cameras.main.worldView;
    return x > view.x - MARGIN && x < view.right + MARGIN && y > view.y - MARGIN && y < view.bottom + MARGIN;
  }

  private follow(resident: Resident): void {
    const { figure } = resident;
    if (this.borrowed.has(figure.who as Who)) return;
    const post = this.postOf(figure.who as Who);
    const seen = figure.visible && this.inPicture(figure.image);
    if (post === resident.post && (seen || !figure.walking)) return;
    resident.post = post;
    if (post && seen) return void figure.stand(null).go(post, 40, () => this.arrived(resident));
    if (post) figure.put(post);
    this.arrived(resident);
  }

  /** A small sign over whoever has something to tell him. */
  private mark({ figure }: Resident): void {
    const who = figure.who as Who;
    const wanted = figure.visible && !this.borrowed.has(who) && this.talk.waiting(who);
    let mark = this.marks.get(who);
    if (!wanted) return void mark?.setVisible(false);
    if (!mark) this.marks.set(who, mark = this.world.scene.add.image(0, 0, 'country-folk', 'speech:0').setOrigin(0.5, 1));
    mark.setVisible(true).setPosition(figure.image.x + 5, figure.image.y - 25 + Math.round(Math.sin(this.clock * 3))).setDepth(figure.image.depth + 1);
  }

  update(dt: number): void {
    this.clock += dt;
    const look = (this.lookIn -= dt) <= 0;
    if (look) this.lookIn = MARK;
    const { player } = this.world;
    for (const resident of this.residents) {
      const { figure } = resident;
      if (look) this.follow(resident);
      if (!figure.visible) { if (look) this.mark(resident); continue; }
      figure.update(dt);
      if (Math.hypot(player.x - figure.image.x, player.y - figure.image.y) < NOTICE) figure.lookAt(player);
      this.mark(resident);
    }
  }
}
