import type Phaser from 'phaser';
import { registerAtlas } from '../art/landmarks/atlas.ts';
import type { Tone } from '../bridge.ts';
import { rupees } from '../format.ts';
import { LOTS, type LotId } from '../life/enclave/lots.ts';
import { Minigame, type MinigameResult } from './base.ts';
import { auctionSprites, paintSale } from './auction/art.ts';
import { Bidding, HIS, SEATS, type Happening } from './auction/room.ts';
import { canvas } from './gym/picture.ts';

type Image = Phaser.GameObjects.Image;
const ATLAS = 'enclave-auction';
const CROWD = 'enclave-life';
const CHAIR = 58;
const PAUSE = 2.1;
/** From the bottom of the screen to the floor under the chairs, so that the page can write below it. */
const ROW = 44;
const BIDDERS = ['pearls', 'blazer', 'rebello', 'aman', 'linen', 'runner'] as const;
const NINA = { smiles: 13, waits: 0, winces: 16 } as const;
const MOODS = { smiles: 'Nina is smiling', waits: 'Nina is looking at her mother', winces: 'Nina is looking at her shoes' } as const;

const COUNTS = ['Going', 'Going, and I am in no hurry'] as const;
/** What is said when something happens, and how loudly. */
const SAID: Partial<Record<Happening, { line: string; tone: Tone; shout?: string }>> = {
  bid: { line: 'The gentleman with the nose. Thank you, sir.', tone: 'gold', shout: 'YOUR BID' }, scratch: { line: 'Nobody saw. Bliss.', tone: 'good' }, sneeze: { line: 'Bless you. That is a great deal of money, sir.', tone: 'bad', shout: 'SNEEZE' },
  rival: { line: 'In the room, against you.', tone: 'info' }, broke: { line: 'He raises his hand and points at the ceiling, which he admires.', tone: 'bad' },
};

/** Three lots, one hammer, and an itch. */
export class Auction extends Minigame {
  private lots: LotId[] = [];
  private index = 0;
  private cash = 0;
  private room!: Bidding;
  private won: Record<string, number> = {};
  private pause = 0;
  private heads: Image[] = [];
  private paddle!: Image;
  private raised = 0;
  private look!: Image;
  private tara!: Image;
  private nina!: Image;
  private gavel!: Image;
  private item!: Image;
  private scratching = 0;
  private words = '';
  private shout: { text: string; tone: Tone } = { text: '', tone: 'info' };
  private view = '';

  constructor() {
    super('auction');
  }

  protected begin(): void {
    Object.assign(this, { index: 0, won: {}, pause: 0, heads: [], raised: 0, scratching: 0, shout: { text: '', tone: 'info' }, view: '' });
    this.lots = this.options.lots as LotId[];
    this.cash = this.state.balanceInr;
    this.cameras.main.setBackgroundColor(0xa88a62).setRoundPixels(true);
    this.furnish();
    this.press('E SPACE ENTER', () => this.react(this.room.bid()));
    this.press('S DOWN', () => this.scratch());
    this.audio.bed('crowd', 0.04);
    this.events.once('shutdown', () => this.audio.quiet());
    this.open(0);
  }

  protected score(): number {
    return Object.keys(this.won).length;
  }

  private seat(index: number): number {
    return Math.round(this.scale.width / 2 + (index - (SEATS - 1) / 2) * CHAIR);
  }

  private furnish(): void {
    const { width, height } = this.scale;
    const floor = Math.round(height * 0.46);
    const middle = Math.round(width / 2);
    registerAtlas(this, ATLAS, auctionSprites, 512);
    this.add.image(0, 0, canvas(this, 'auction-room', paintSale(width, height, floor))).setOrigin(0);
    const put = (x: number, y: number, frame: string, texture = ATLAS): Image => this.add.image(x, y, texture, frame).setOrigin(0.5, 1).setDepth(y);
    this.tara = put(middle, floor + 6, 'gavel:0', CROWD).setScale(2);
    put(middle, floor + 28, 'lectern:0');
    this.gavel = put(middle + 16, floor - 17, 'gavel:0').setDepth(floor + 40);
    this.nina = put(middle - 62, floor + 12, 'nina:0', CROWD).setScale(2);
    put(middle + 86, floor + 30, 'plinth:0');
    this.item = put(middle + 86, floor - 2, 'lot-duck:0').setDepth(floor + 31);
    this.look = put(0, height - ROW - 28, 'look:0').setOrigin(0.5).setDepth(height - ROW - 44);
    this.heads = BIDDERS.map((who, i) => this.sitter(who, i, height));
    this.paddle = put(0, 0, 'paddle:0').setDepth(height - 21).setVisible(false);
  }

  /** From behind, as one always sees people at a sale. */
  private sitter(who: string, i: number, height: number): Image {
    const mine = i === HIS;
    const head = mine ? this.add.image(this.seat(i), height - ROW, 'aman-' + this.state.outfit, 3) : this.add.image(this.seat(i), height - ROW, CROWD, who + ':3');
    this.add.image(this.seat(i), height - ROW + 22, ATLAS, mine ? 'mine:0' : 'seat:0').setOrigin(0.5, 1).setDepth(height - 10);
    return head.setOrigin(0.5, 1).setScale(2).setDepth(height - 20);
  }

  // --- One lot after another ---

  private open(index: number): void {
    this.index = index;
    const lot = LOTS[this.lots[index]];
    this.room = new Bidding(lot, this.cash, this.state.day * 10 + index, index * 0.6);
    this.item.setFrame(`lot-${this.lots[index]}:0`);
    this.say(`${lot.name}. ${lot.story}. Who starts me at ${rupees(this.room.price)}?`, '', 'info');
  }

  private say(words: string, shout: string, tone: Tone): void {
    this.words = words;
    this.shout = { text: shout, tone };
  }

  private scratch(): void {
    const happened = this.room.scratch();
    if (happened !== 'quiet') this.scratching = 0.5;
    this.react(happened);
  }

  private react(happened: Happening): void {
    if (happened === 'quiet') return;
    const said = SAID[happened];
    if (said) this.say(said.line, said.shout ?? '', said.tone);
    if (happened === 'bid' || happened === 'sneeze' || happened === 'rival') this.raise(happened);
    if (happened === 'broke') this.audio.cue('error', { volume: 0.08 });
    if (happened === 'call') this.say(`${COUNTS[this.room.calls - 1]}. ${rupees(this.room.price)}${this.room.leader === HIS ? ', with you' : ''}.`, '', 'info');
    if (happened === 'sold' || happened === 'passed') this.hammer();
  }

  private raise(happened: Happening): void {
    this.raised = 1;
    this.paddle.setPosition(this.seat(this.room.leader ?? HIS) + 17, this.scale.height - ROW - 24);
    this.audio.cue(happened === 'sneeze' ? 'grunt' : 'pop', { volume: 0.1, rate: happened === 'sneeze' ? 1.5 : 1 });
  }

  private hammer(): void {
    const { his, price, sold } = this.room.result!;
    const { name } = LOTS[this.lots[this.index]];
    if (his) {
      this.take(price);
      this.cash -= price;
    }
    this.audio.cue('stamp', { volume: 0.16 });
    this.tweens.add({ targets: this.gavel, angle: -50, duration: 90, yoyo: true, repeat: 1 });
    this.say(his ? `${name}, to the gentleman in the fourth chair. May it behave.` : sold ? 'Sold. To somebody who will have to explain it at home.' : 'Nobody. It goes back into the cupboard, with its feelings.', his ? 'SOLD TO YOU' : sold ? 'SOLD' : 'PASSED', his ? 'gold' : 'info');
    this.pause = PAUSE;
  }

  /** The hammer is final. It is his from this moment, and not when the evening ends. It falls once, however often he gets up. */
  private take(price: number): void {
    const id = this.lots[this.index];
    if (id in this.won) return;
    this.won[id] = price;
    (this.options.sold as (id: LotId, price: number) => void)(id, price);
  }

  /** Getting up does not take back a bid. Whatever he was leading for has been knocked down to his empty chair. */
  protected finish(result: MinigameResult): void {
    const { result: sold, leader, price } = this.room;
    if (!sold && leader === HIS) this.take(price);
    super.finish({ ...result, won: this.score() > 0, score: this.score(), extra: this.won });
  }

  // --- Time ---

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    if (this.pause > 0) this.wait(dt);
    else if (this.room.result === null) this.react(this.room.update(dt));
    this.animate(dt);
    this.tell();
  }

  private wait(dt: number): void {
    this.pause -= dt;
    if (this.pause > 0) return;
    if (this.index + 1 < this.lots.length) this.open(this.index + 1);
    else this.finish({ finished: true, won: false, score: 0 });
  }

  private animate(dt: number): void {
    const { gaze, watched, nina, itch, leader } = this.room;
    this.look.setX(this.seat(gaze)).setTint(watched ? 0xffb0a0 : 0xffffff);
    this.tara.setFrame(`gavel:${gaze < 1.8 ? 6 : gaze > 3.2 ? 9 : 0}`);
    this.nina.setFrame('nina:' + NINA[nina]);
    this.raised = Math.max(0, this.raised - dt * 0.9);
    this.scratching = Math.max(0, this.scratching - dt);
    this.paddle.setVisible(this.raised > 0.1);
    const twitch = itch > 0.6 || this.scratching ? Math.round(Math.sin(this.time.now / (this.scratching ? 22 : 45)) * (itch + this.scratching * 2)) : 0;
    this.heads.forEach((head, i) => head.setX(this.seat(i) + (i === HIS ? twitch : 0)).setY(this.scale.height - ROW - (i === leader ? 3 : 0)));
  }

  private tell(): void {
    const { price, leader, asking, itch, nina, watched } = this.room;
    const lot = LOTS[this.lots[this.index]];
    const view = {
      title: `Lot ${this.index + 1} of ${this.lots.length}. ${lot.name}`, shout: this.shout.text, tone: this.shout.tone,
      stats: [['Price', rupees(price)], ['With', leader === null ? 'Nobody' : leader === HIS ? 'You' : 'The room'], ['In your pocket', rupees(this.cash)]] as const,
      meters: [{ label: watched ? 'Nose, watched' : 'Nose', value: Math.round(itch * 20) / 20, tone: watched || itch > 0.75 ? 'bad' as const : 'info' as const }],
      hint: [`“${this.words}”`, MOODS[nina], leader === HIS ? 'S scratches' : `E bids ${rupees(asking)}, S scratches`].join('  ·  '),
    };
    const key = JSON.stringify(view);
    if (key === this.view) return;
    this.view = key;
    this.hud(view);
  }
}
