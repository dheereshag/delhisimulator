import { did } from '../../life/enclave.ts';
import { advance, stage, type StoryId } from '../../life/enclave/stories.ts';
import { track } from '../../life/stats.ts';
import type { IconId } from '../../art/icons.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { Hands } from '../gali/hands.ts';
import type { Point, World } from '../world.ts';
import { CAST } from './cast.ts';
import { converse, feel, type Find, type Speaker } from './script.ts';
import { beatOf, readyWith } from './stories/index.ts';
import type { Beat, Who } from './stories/types.ts';
import { hasSigned, SIGNERS } from './stories/union.ts';

/** Something he can do with somebody, besides talking. */
export interface Offer {
  id: string;
  who: Who;
  label: (state: SimState) => string;
  when?: (state: SimState) => boolean;
  icon?: IconId;
  run: (by: Speaker) => void;
}

/** Everybody's conversations: first the signature, then the story, then the business, then the weather. */
export class Talk {
  private readonly offers: Offer[] = [];
  /** Says what cannot wait, such as what is wrong with his watch. True when that was it for now. */
  first: (who: Who, by: Speaker) => boolean = () => false;
  /** Takes somebody for a drive, and comes back to the story afterwards. */
  outing: (then: () => void) => void = then => then();
  private readonly said: Partial<Record<Who, number>> = {};

  constructor(private readonly world: World, readonly hands: Hands, private readonly find: (who: string) => Point | null) {}

  /** Whoever a line belongs to. Somebody who is out of sight is still called by his name. */
  private who(by: Speaker): Find {
    return who => ({ name: CAST[who as Who].name, at: this.find(who) ?? by.at });
  }

  offer(...offers: Offer[]): void {
    this.offers.push(...offers);
  }

  /** He owes somebody a conversation. */
  waiting(who: Who): boolean {
    return this.asks(who) || readyWith(this.world.state, who) !== null;
  }

  private on(who: Who): Offer[] {
    return this.offers.filter(offer => offer.who === who && (offer.when?.(this.world.state) ?? true));
  }

  to(who: Who, by: Speaker): void {
    if (this.first(who, by)) return;
    // He has come with a pen. Everything else can be told another time.
    if (this.asks(who)) return this.sign(who, by);
    const story = readyWith(this.world.state, who);
    if (story) return this.tell(story, by);
    const offers = this.on(who);
    if (!offers.length) return this.chat(who, by);
    const options: MenuOption[] = offers.map(({ id, label, icon }) => ({ id, label: label(this.world.state), icon }));
    this.world.menu({ title: this.greeting(who), options: [...options, { id: 'chat', label: 'Just talk' }] }, id => {
      if (id === 'chat') this.chat(who, by);
      else offers.find(offer => offer.id === id)!.run(by);
    }, { from: { at: by.at, speaker: by.name } });
  }

  private greeting(who: Who): string {
    const { chatter } = CAST[who];
    return chatter[(this.world.state.day + (this.said[who] ?? 0)) % chatter.length];
  }

  private chat(who: Who, by: Speaker): void {
    this.said[who] = (this.said[who] ?? 0) + 1;
    this.world.shout(this.greeting(who), by.at, by.name);
    this.world.apply(state => track(state, 'chats'));
  }

  // --- Hemlata's letter ---

  private asks(who: Who): boolean {
    const { state } = this.world;
    return stage(state, 'union') === 1 && who in SIGNERS && !hasSigned(state, who);
  }

  private sign(who: Who, by: Speaker): void {
    converse(this.world, SIGNERS[who]!, by, () => {
      this.world.audio.cue('stamp', { volume: 0.12 });
      this.world.float('Signed', 'good', by.at);
      this.world.apply(state => did(state, 'sign-' + who));
    });
  }

  // --- Stories ---

  private tell(id: StoryId, by: Speaker): void {
    const beat = beatOf(this.world.state, id)!;
    converse(this.world, beat.says, by, () => this.work(id, beat, by), this.who(by));
  }

  /** Doing it badly is still doing it. Walking off means that the scene waits for another day. */
  private work(id: StoryId, beat: Beat, by: Speaker): void {
    // Whatever is said after a drive is said in the car.
    if (beat.outing) return this.outing(() => this.after(id, beat, { name: by.name, at: this.world.player }));
    if (!beat.work) return this.after(id, beat, by);
    this.hands.start({ work: beat.work, done: () => this.after(id, beat, by) });
  }

  private after(id: StoryId, beat: Beat, by: Speaker): void {
    converse(this.world, beat.after ?? [], by, () => this.ask(id, beat, by), this.who(by));
  }

  private ask(id: StoryId, beat: Beat, by: Speaker): void {
    if (!beat.ask) return this.finish(id, beat);
    const { title, options } = beat.ask;
    this.world.menu({ title, options: options.map(({ label }, i) => ({ id: String(i), label })) }, choice => {
      const { says, gain, then } = options[Number(choice)];
      converse(this.world, says, by, () => {
        feel(this.world, gain, then);
        this.finish(id, beat);
      }, this.who(by));
    }, { cancel: null, from: { at: by.at, speaker: by.name } });
  }

  private finish(id: StoryId, { gain, then, news }: Beat): void {
    feel(this.world, gain, state => advance(track(then?.(state) ?? state, 'storyScenes'), id));
    if (!news) return;
    this.world.audio.cue('quest', { volume: 0.12 });
    this.world.toast(news.title, { text: news.text, tone: 'gold', icon: 'orchid' });
  }
}

