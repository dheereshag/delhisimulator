import type Phaser from 'phaser';
import { BUBBLES, marks, type Bubble, type Neighbour } from '../../art/friends.ts';
import { friendOf, type FriendId } from '../../life/social.ts';
import { FRIEND_IDS } from '../../life/stories/index.ts';
import { openNow, stepOf } from '../../life/stories/story.ts';
import { isBirthday } from '../../life/stories/talk.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, World } from '../world.ts';
import { NEIGHBOURS, type Cast } from './cast.ts';

type Picture = Phaser.GameObjects.Image;

const HEAD = 24;
const PIN = 27;
/** A story shows from afar, and small talk only from near by. */
const NEAR = 115;
const REACTION = 1.7;
/** A face he pulls shows at his shoulder, because the words hang over his head. */
const SHOULDER = { x: 16, y: 5, hop: 5 } as const;

/** Bubbles over friends, and pins over places where something has to be done. */
export class Signs {
  private readonly world: World;
  private readonly cast: Cast;
  private readonly bubbles: Map<Neighbour, Picture>;
  private readonly pins: Picture[];
  /** Over the place he is taking somebody to. */
  private readonly finish: Picture;
  private reaction: { id: Neighbour; bubble: Bubble; left: number } | null = null;
  private clock = 0;
  /** What can be done at this minute, by whose story it belongs to. */
  private agenda = new Map<FriendId, 'person' | 'place'>();

  constructor(world: World, cast: Cast) {
    this.world = world;
    this.cast = cast;
    for (const [key, sprite] of Object.entries(marks)) registerSprite(world.scene, key, sprite);
    const picture = (key: string): Picture => world.scene.add.image(0, 0, key, 0).setOrigin(0.5, 1).setDepth(DEPTH_GLOW).setVisible(false);
    this.bubbles = new Map(NEIGHBOURS.map(id => [id, picture('friend-bubble')]));
    this.pins = FRIEND_IDS.map(() => picture('friend-pin'));
    this.finish = picture('friend-pin');
  }

  /** How somebody takes what he has just said or given. */
  react(id: Neighbour, bubble: Bubble): void {
    this.reaction = { id, bubble, left: REACTION };
  }

  private bubbleFor(id: Neighbour, far: number): Bubble | null {
    const { world: { state, free }, reaction } = this;
    if (reaction?.id === id) return reaction.bubble;
    if (!free || this.cast.companion === id) return null;
    if (this.agenda.get(id) === 'person' && !this.cast.guests.has(id)) return 'story';
    if (far > NEAR) return null;
    return isBirthday(id, state.day) ? 'birthday' : friendOf(state, id).talkedOn !== state.day ? 'talk' : null;
  }

  /** After every minute, and whenever a friendship has moved. */
  sync(): void {
    const { state } = this.world;
    const open = FRIEND_IDS.filter(id => openNow(state, id));
    this.agenda = new Map(open.map(id => [id, ['errand', 'search'].includes(stepOf(state, id)!.do) ? 'place' : 'person']));
  }

  update(dt: number): void {
    this.clock += dt;
    if (this.reaction && (this.reaction.left -= dt) <= 0) this.reaction = null;
    const bob = Math.round(Math.sin(this.clock * 3));
    for (const [id, picture] of this.bubbles) this.showBubble(id, picture, bob);
    FRIEND_IDS.forEach((id, i) => this.showPin(this.pins[i], this.agenda.get(id) === 'place' ? this.cast.goalOf(id) : null, bob));
    this.showPin(this.finish, this.cast.goal, bob);
  }

  private showPin(pin: Picture, at: Point | null, bob: number): void {
    pin.setVisible(!!at);
    if (at) pin.setPosition(at.x, at.y - PIN + bob * 2);
  }

  private showBubble(id: Neighbour, picture: Picture, bob: number): void {
    const { player } = this.world;
    const at = this.cast.spotOf(id);
    const bubble = at && this.bubbleFor(id, Math.hypot(at.x - player.x, at.y - player.y));
    picture.setVisible(!!bubble);
    if (!bubble) return;
    const head = this.cast.headOf(id);
    picture.setFrame(BUBBLES.indexOf(bubble));
    if (this.reaction?.id !== id) return void picture.setPosition(head.x + 9, head.y - HEAD + bob);
    const hop = Math.max(0, Math.sin((REACTION - this.reaction.left) * 9)) * SHOULDER.hop * this.reaction.left / REACTION;
    picture.setPosition(head.x + SHOULDER.x, Math.round(head.y - SHOULDER.y - hop));
  }

  destroy(): void {
    for (const picture of [...this.bubbles.values(), ...this.pins, this.finish]) picture.destroy();
  }
}
