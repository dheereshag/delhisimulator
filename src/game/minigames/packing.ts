import type Phaser from 'phaser';
import { AIRPORT_ATLAS, airportSprites } from '../art/airport.ts';
import { BLEED, BODY, FLOOR, INSIDE, roomFloor } from '../art/airport/suitcase.ts';
import { CELL, thingSprites } from '../art/airport/things.ts';
import { registerAtlas } from '../art/landmarks/atlas.ts';
import { BAGS, cellsOf, decode, encode, fits, FLATTERY, forgotten, fullness, itemOf, lift, misplaced, overBy, place, spoils, weigh, type Bag } from '../life/flights/packing.ts';
import type { Placed } from '../life/flights/state.ts';
import type { Tone } from '../bridge.ts';
import { registerSprite } from '../textures.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { Lid } from './packing/lid.ts';

type Image = Phaser.GameObjects.Image;
interface Point { x: number; y: number }

const FLOOR_SECONDS = 45;
const PACE = 170;
/** Where everything lies before anybody has made a decision. */
const PILE: Record<string, readonly [x: number, y: number]> = {
  cooker: [6, 30], jacket: [66, 30], shoes: [112, 32], shirts: [4, 80], jeans: [50, 82], sweets: [96, 80], pickle: [4, 116], noodles: [38, 116],
  camera: [70, 118], bank: [104, 114], book: [122, 116], bat: [4, 154], wash: [108, 154], umbrella: [6, 176], sparklers: [84, 176], papers: [54, 200],
};
const WATCHERS = [
  '“Is that a pressure cooker?” asks the entire queue.', 'A child counts my socks aloud. There are nine.', '“My son also packs like this,” says a lady to nobody.', 'Somebody offers advice in a language I do not have.', 'A man has sat down to watch. He has brought tea.',
] as const;
const NEVER = { cabin: 'not in the cabin bag', case: 'only in the cabin bag', anywhere: 'will not fly at all' } as const;

/** Everything that three people want him to take, and one suitcase. */
export class Packing extends Minigame {
  private placed: Placed[] = [];
  private pile: string[] = [];
  private images = new Map<string, Image>();
  private held: Placed | null = null;
  private at: Point = { x: 0, y: 0 };
  private hand!: Phaser.GameObjects.Graphics;
  private keys!: Record<'w' | 'a' | 's' | 'd' | 'up' | 'left' | 'down' | 'right', Phaser.Input.Keyboard.Key>;
  private lid: Lid | null = null;
  private watchers: Image[] = [];
  private left = 0;
  private warned = false;
  private said = '';
  private shown = '';
  private ended = false;

  constructor() {
    super('packing');
  }

  private get public_(): boolean { return this.options.floor === true; }
  private get checked(): boolean { return this.options.checked !== false; }

  protected begin(): void {
    const numbers = Object.fromEntries(Object.entries(this.options).filter(([, value]) => typeof value === 'number')) as Record<string, number>;
    Object.assign(this, {
      placed: decode(numbers), pile: [...this.options.pile as string[]], images: new Map(), held: null, at: { x: 150, y: 120 }, lid: null, watchers: [], left: FLOOR_SECONDS, warned: false, shown: '', ended: false,
      said: this.public_ ? 'Everybody is watching. What stays on the floor stays here.' : 'Mum, on the phone: “Stand the pickle up, between two soft things. It is alive.”',
    });
    this.paint();
    this.listen();
    this.settle();
    this.tell();
  }

  private paint(): void {
    const camera = this.cameras.main;
    camera.setBackgroundColor(this.public_ ? 0xc9c6ba : 0x8d8178).setRoundPixels(true);
    camera.setZoom(Math.max(1, Math.floor(Math.min(this.scale.width / FLOOR.w, this.scale.height / FLOOR.h)))).centerOn(FLOOR.w / 2, FLOOR.h / 2);
    const floor = `packing-floor-${Number(this.public_)}${Number(this.checked)}`;
    registerSprite(this, floor, roomFloor(this.public_, this.checked));
    this.add.image(-BLEED, -BLEED, floor).setOrigin(0);
    this.add.image(BODY.x + BODY.w / 2, BODY.y + BODY.h - 6, `aman-${this.state.outfit}`, 0).setOrigin(0.5, 1).setScale(3).setDepth(1);
    for (const id of this.pile) this.thing(id);
    this.hand = this.add.graphics().setDepth(20);
    if (this.public_) this.crowd();
  }

  private thing(id: string): void {
    registerSprite(this, 'thing-' + id, thingSprites[id]);
    this.images.set(id, this.add.image(0, 0, 'thing-' + id).setDepth(3));
  }

  private crowd(): void {
    registerAtlas(this, AIRPORT_ATLAS, airportSprites());
    this.watchers = Array.from({ length: 11 }, (_, i) => this.add.image(18 + i * 39, 262 + (i % 3) * 5, AIRPORT_ATLAS, `crowd${(i * 5 + this.state.day) % 16}:3`).setOrigin(0.5, 1).setScale(2).setDepth(25));
  }

  private listen(): void {
    this.keys = this.input.keyboard!.addKeys({ w: 'W', a: 'A', s: 'S', d: 'D', up: 'UP', left: 'LEFT', down: 'DOWN', right: 'RIGHT' }, false) as typeof this.keys;
    this.press('E SPACE', () => this.act());
    this.press('R Q', () => this.turn());
    this.press('F ENTER', () => this.close());
    this.input.mouse?.disableContextMenu();
    this.input.on('pointermove', ({ worldX, worldY }: Phaser.Input.Pointer) => { this.at = { x: worldX, y: worldY }; });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.at = { x: pointer.worldX, y: pointer.worldY };
      if (pointer.rightButtonDown()) this.turn();
      else this.act();
    });
    // Dragged or clicked twice, both are ways of moving a thing.
    this.input.on('pointerup', () => { if (this.held && this.moved > 14) this.drop(); });
  }

  // --- Where things are ---

  private size({ id, turn }: { id: string; turn: number }): Point {
    const cells = cellsOf(id, turn);
    return { x: Math.max(...cells.map(({ x }) => x)) + 1, y: Math.max(...cells.map(({ y }) => y)) + 1 };
  }

  /** The middle of a thing on the screen. */
  private middle(one: Placed): Point {
    const { x: w, y: h } = this.size(one);
    if (one.bag === 'worn') return { x: BODY.x + 18 + this.placed.filter(({ bag }) => bag === 'worn').findIndex(({ id }) => id === one.id) * 26, y: BODY.y + 32 };
    const { x, y } = INSIDE[one.bag];
    return { x: x + (one.x + w / 2) * CELL, y: y + (one.y + h / 2) * CELL };
  }

  private settle(): void {
    for (const [id, image] of this.images) {
      const one = this.placed.find(each => each.id === id);
      const { x, y } = one ? this.middle(one) : this.onFloor(id);
      image.setPosition(x, y).setAngle((one?.turn ?? 0) * 90).setScale(one?.bag === 'worn' ? 0.55 : 1).setDepth(3).setAlpha(1);
    }
  }

  private onFloor(id: string): Point {
    const [x, y] = PILE[id] ?? [60, 210];
    const { x: w, y: h } = this.size({ id, turn: 0 });
    return { x: x + w * CELL / 2, y: y + h * CELL / 2 };
  }

  private under(): string | null {
    const near = [...this.images].map(([id, image]) => ({ id, far: this.farFrom(id, image) })).filter(({ far }) => far < 9);
    return near.sort((a, b) => a.far - b.far)[0]?.id ?? null;
  }

  /** Pixels from the hand to the nearest square of a thing. */
  private farFrom(id: string, image: Image): number {
    const turn = image.angle < 0 ? image.angle / 90 + 4 : image.angle / 90;
    const { x: w, y: h } = this.size({ id, turn });
    const { scale } = image;
    return Math.min(...cellsOf(id, turn).map(({ x, y }) => Math.hypot(image.x + (x + 0.5 - w / 2) * CELL * scale - this.at.x, image.y + (y + 0.5 - h / 2) * CELL * scale - this.at.y)));
  }

  /** Where it would go if he let go now, or null above the floor. */
  private target(): Placed | null {
    const { held, at } = this;
    if (!held) return null;
    if (at.x > BODY.x && at.y > BODY.y) return { ...held, bag: 'worn', x: 0, y: 0, turn: 0 };
    const { x: w, y: h } = this.size(held);
    const bags: Bag[] = this.checked ? ['case', 'cabin'] : ['cabin'];
    for (const bag of bags) if (bag !== 'worn') {
      const [cols, rows] = [BAGS[bag].w, BAGS[bag].h];
      const { x, y } = INSIDE[bag];
      if (at.x < x - 12 || at.y < y - 12 || at.x > x + cols * CELL + 12 || at.y > y + rows * CELL + 12) continue;
      const clamp = (value: number, most: number): number => Math.max(0, Math.min(most, value));
      return { ...held, bag, x: clamp(Math.round((at.x - x) / CELL - w / 2), cols - w), y: clamp(Math.round((at.y - y) / CELL - h / 2), rows - h) };
    }
    return null;
  }

  // --- His hands ---

  private from: Point = { x: 0, y: 0 };
  private get moved(): number { return Math.hypot(this.at.x - this.from.x, this.at.y - this.from.y); }

  private act(): void {
    if (this.ended) return;
    if (this.lid) return this.sit();
    if (this.held) return this.drop();
    const id = this.under();
    if (!id) return;
    this.from = { ...this.at };
    this.held = this.placed.find(one => one.id === id) ?? { id, bag: 'case', x: 0, y: 0, turn: 0 };
    this.placed = lift(this.placed, id);
    this.said = itemOf(id)!.line;
    this.audio.cue('pop', { volume: 0.05 });
    this.tell();
  }

  private turn(): void {
    if (!this.held) return;
    this.held = { ...this.held, turn: (this.held.turn + 1) % 4 };
    this.audio.cue('whoosh', { volume: 0.05 });
  }

  private drop(): void {
    const { held } = this;
    if (!held) return;
    const goal = this.target();
    if (goal && !fits(this.placed, goal)) {
      this.said = goal.bag !== 'worn' ? 'Two things in one place. The suitcase does not do that either.' : itemOf(held.id)?.cloth ? 'Three layers. I can no longer lower my arms.' : 'You cannot wear that. I have tried.';
      this.audio.cue('error', { volume: 0.05 });
      return this.tell();
    }
    this.held = null;
    if (goal) this.placed = place(this.placed, goal);
    if (goal) this.said = this.remark(goal);
    this.audio.cue(goal ? 'clank' : 'tick', { volume: 0.05, rate: goal && itemOf(goal.id)?.cloth ? 0.6 : 1 });
    this.settle();
    this.tell();
  }

  private remark(one: Placed): string {
    const { name, never } = itemOf(one.id)!;
    if (never === one.bag || never === 'anywhere') return `${name}: ${NEVER[never!]}.`;
    if (spoils(this.placed)[one.id] === 'leaked') return 'It would leak like that. Upright, and something soft on two sides.';
    if (spoils(this.placed)[one.id] === 'squashed') return 'Something heavy lies on it. It will arrive as a flat idea.';
    return this.public_ ? WATCHERS[this.placed.length % WATCHERS.length] : this.said;
  }

  // --- Shut it ---

  private close(): void {
    if (this.lid || this.ended) return;
    if (this.held) this.drop();
    if (this.held) return;
    const missing = forgotten(this.placed).filter(id => this.pile.includes(id));
    if (!this.warned && missing.length) {
      this.warned = true;
      this.said = missing.includes('papers') ? 'The passport is still on the floor. Close it anyway? F again.' : `Still on the floor: ${missing.map(id => itemOf(id)!.name.toLowerCase()).join(', ')}. F closes it anyway.`;
      return this.tell();
    }
    if (!this.checked || this.public_ || !this.placed.some(({ bag }) => bag === 'case')) return this.shut();
    this.lid = new Lid(this, this.state.outfit, fullness(this.placed));
    this.said = 'Space: sit down on it. The zip only runs while the lid is down.';
    this.tell();
  }

  private sit(): void {
    if (!this.lid?.jump()) return;
    this.time.delayedCall(150, () => {
      this.audio.play('thud');
      this.audio.cue('grunt', { volume: 0.04 });
      this.cameras.main.shake(90, 0.003);
    });
  }

  private shut(): void {
    if (this.ended) return;
    this.ended = true;
    this.audio.cue('quest', { volume: 0.06 });
    this.hud({ title: 'Shut', shout: this.public_ ? 'Applause' : 'It is shut', tone: 'good', hint: '' });
    this.time.delayedCall(700, () => this.finish({ finished: true, won: true, score: this.score() }));
  }

  /** However he leaves, the things stay where he has put them. */
  protected override finish(result: MinigameResult): void {
    super.finish({ ...result, extra: encode(this.placed) });
  }

  protected override score(): number {
    const over = overBy(weigh(this.placed, 'case'), BAGS.case.limit) + overBy(weigh(this.placed, 'cabin'), BAGS.cabin.limit);
    return Math.max(0, Math.round(100 - 15 * (misplaced(this.placed).length + Object.keys(spoils(this.placed)).length + forgotten(this.placed).length) - 6 * over));
  }

  // --- The numbers ---

  /** The scale at home wants to be liked. */
  private reading(bag: 'case' | 'cabin'): { kg: string; over: boolean } {
    const kind = this.options.hook ? 0 : bag === 'case' ? FLATTERY : FLATTERY / 3;
    const kg = Math.max(0, weigh(this.placed, bag) - kind);
    return { kg: `${kg.toFixed(1)} / ${BAGS[bag].limit} kg`, over: kg > BAGS[bag].limit };
  }

  private describe({ id }: Placed): string {
    const { name, kg, never, leaks, cloth } = itemOf(id)!;
    return [`${name} · ${kg} kg`, never && NEVER[never], leaks && 'upright, cloth on two sides', cloth && 'can be worn', 'R turns it'].filter(Boolean).join(' · ');
  }

  private tell(): void {
    const [big, small] = [this.reading('case'), this.reading('cabin')];
    const tone = (over: boolean): Tone => over ? 'bad' : 'good';
    const meters = [
      ...(this.checked ? [{ label: 'Suitcase', value: Math.min(1, parseFloat(big.kg) / BAGS.case.limit), tone: tone(big.over) }] : []),
      { label: 'Cabin bag', value: Math.min(1, parseFloat(small.kg) / BAGS.cabin.limit), tone: tone(small.over) },
      ...(this.public_ ? [{ label: 'Patience of the queue', value: this.left / FLOOR_SECONDS, tone: tone(this.left < 12) }] : []),
    ];
    const hint = this.held ? this.describe(this.held) : this.lid ? this.said : `${this.said} · E or click to pick up, F to shut it`;
    const view = { title: this.public_ ? 'On the floor of the airport' : this.options.hook ? 'Packing' : 'Packing, by the bathroom scale', stats: [...(this.checked ? [['Suitcase', big.kg] as const] : []), ['Cabin bag', small.kg] as const], hint, meters };
    const key = JSON.stringify({ ...view, meters: this.public_ ? Math.ceil(this.left) : 0 });
    if (key === this.shown) return;
    this.shown = key;
    this.hud(view);
  }

  update(_: number, ms: number): void {
    if (this.ended) return;
    const dt = Math.min(0.05, ms / 1000);
    if (this.lid) {
      if (this.lid.update(dt)) this.shut();
      return;
    }
    this.steer(dt);
    this.draw();
    if (this.public_) this.watch(dt);
  }

  private steer(dt: number): void {
    const { w, a, s, d, up, left, down, right } = this.keys;
    const x = Number(d.isDown || right.isDown) - Number(a.isDown || left.isDown);
    const y = Number(s.isDown || down.isDown) - Number(w.isDown || up.isDown);
    this.at = { x: Math.max(4, Math.min(FLOOR.w - 4, this.at.x + x * PACE * dt)), y: Math.max(4, Math.min(FLOOR.h - 4, this.at.y + y * PACE * dt)) };
  }

  private watch(dt: number): void {
    this.left -= dt;
    this.watchers.forEach((one, i) => one.setY(262 + (i % 3) * 5 + Math.sin(this.time.now / 260 + i * 1.7) * 1.5));
    this.tell();
    if (this.left > 0) return;
    this.shut();
  }

  /** The hand, what is in it, and the squares it would take. */
  private draw(): void {
    const { hand, at, held } = this;
    hand.clear();
    const goal = this.target();
    if (goal && goal.bag !== 'worn') {
      const { x, y } = INSIDE[goal.bag];
      hand.fillStyle(fits(this.placed, goal) ? 0x8fe07a : 0xe0503a, 0.45);
      for (const cell of cellsOf(goal.id, goal.turn)) hand.fillRect(x + (goal.x + cell.x) * CELL, y + (goal.y + cell.y) * CELL, CELL - 1, CELL - 1);
    }
    if (held) this.images.get(held.id)!.setPosition(at.x, at.y - 3).setAngle(held.turn * 90).setScale(1).setDepth(19).setAlpha(0.94);
    else this.point();
    hand.fillStyle(0x1d1719).fillRect(at.x - 1, at.y - 5, 3, 11).fillRect(at.x - 5, at.y - 1, 11, 3).fillStyle(0xfff6d8).fillRect(at.x, at.y - 4, 1, 9).fillRect(at.x - 4, at.y, 9, 1);
  }

  private point(): void {
    const id = this.under();
    for (const [each, image] of this.images) image.setAlpha(id === null || id === each ? 1 : 0.86);
  }
}
