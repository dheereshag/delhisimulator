import { rupees } from '../../format.ts';
import {
  fileDeed, hint, note, office, OFFICE, PHOTO_PRICE, propertyOf, refund, stampAt, station, today, unite, witnesses, type Station,
} from '../../life/property.ts';
import { boldness } from '../../life/rate.ts';
import { FRIENDS, type FriendId } from '../../life/social.ts';
import { AT } from '../../art/passport/plan.ts';
import { advanceMinutes, formatClock } from '../../simulation.ts';
import type { MenuOption } from '../../types.ts';
import type { Hands } from '../gali/hands.ts';
import type { Bystander } from '../gig/bystander.ts';
import { pass, perform, type Line } from '../office/script.ts';
import type { Point, World } from '../world.ts';
import { friend, lines, person } from './kit.ts';

const CLERK = 'Mr. Batra, deeds';
const PHOTO = 'Always Right, copies and photographs';
/** Where each part of the morning happens. All of it is in the sun. */
const PLACES: Record<Station, Point> = {
  stamp: { x: AT.copies.x + 14, y: AT.copies.y + 12 }, photo: { x: AT.copies.x + 40, y: AT.copies.y + 26 }, thumb: { x: AT.records.x + 18, y: AT.records.y + 14 }, sign: { x: AT.records.x, y: AT.records.y + 8 },
};
const PROMPTS: Record<Station, string> = {
  stamp: 'Buy the stamp paper · 20 min', photo: `Four photographs, no smile · ${rupees(PHOTO_PRICE)} · 10 min`, thumb: 'Both thumbs, for the government', sign: 'Hand in the deed',
};
/** Witnesses wait where there is shade, and then where there is water. */
const SHADE: readonly Point[] = [{ x: 212, y: 1322 }, { x: 246, y: 1322 }];
const WATER: Point = { x: 284, y: 1318 };
const HINTS = {
  shy: 'It is a heavy file. Heavy files sink.', open: 'It is a heavy file. {sum} makes it lighter.', familiar: 'Ah, my friend! {sum}, as always, and it flies.',
} as const;

const witnessName = (id: string): string => FRIENDS[id as FriendId] ?? 'A witness by profession';

/** The day on which a home changes its name: four queues, two thumbs, two witnesses and one lunch. */
export class Registry {
  private readonly people: Bystander[] = [];
  private lost: Bystander | null = null;

  constructor(private readonly world: World, private readonly hands: Hands) {
    for (const id of Object.keys(PLACES) as Station[]) this.addStation(id);
    world.addSpot({
      id: 'homes-witness', at: WATER, radius: 20, first: true, prompt: () => this.lost && this.next === 'sign' ? 'Fetch your witness back from the water seller' : null, use: () => this.fetch(),
    });
  }

  private get next(): Station | null {
    return station(this.world.state);
  }

  private addStation(id: Station): void {
    const { world } = this;
    world.addSpot({
      id: 'homes-registry-' + id, at: PLACES[id], radius: 17, first: true,
      prompt: () => {
        if (this.next !== id) return null;
        const now = office(world.state);
        if (now === 'closed') return `Deeds · Open ${formatClock(OFFICE.opens)} to ${formatClock(OFFICE.closes)}, not on Sundays`;
        return now === 'lunch' ? 'Deeds · Back after lunch, at 2' : PROMPTS[id];
      },
      use: () => this.queue(id),
    });
  }

  private queue(id: Station): void {
    const { world } = this;
    const now = office(world.state);
    if (now === 'closed') return world.speak('A chair, a fan, a locked window. The fan is on.', 3000);
    if (now === 'lunch') return this.lunch();
    if (id === 'stamp') return this.stamp();
    if (id === 'photo') return this.photo();
    if (id === 'thumb') return this.thumbs();
    this.sign();
  }

  private lunch(): void {
    const { world } = this;
    world.menu({ title: 'The window has a sign with a plate on it. It is an accurate drawing of a plate.', options: [
      { id: 'wait', label: 'Share the bench and somebody’s lunch until 2 · +10 energy', icon: 'dal_rice' }, { id: 'go', label: 'Come back later', icon: 'walk' },
    ] }, id => {
      if (id !== 'wait') return;
      pass(world, state => {
        const rested = advanceMinutes(state, Math.max(0, OFFICE.lunch[1] - state.minuteOfDay));
        return { ...rested, life: { ...rested.life, needs: { ...rested.life.needs, energy: Math.min(100, rested.life.needs.energy + 10) } } };
      }, () => world.speak('A lady in the queue gave me half of her bread and asked what I was buying. She said it was a good floor. The third is a good floor.', 5200));
    }, { cancel: null });
  }

  private stamp(): void {
    const { world } = this;
    pass(world, state => stampAt(state, 'stamp', 20), () => {
      world.audio.cue('stamp');
      perform(world, lines({ at: AT.copies, name: PHOTO }, ['Stamp paper. It is only paper until you are afraid of it.', '> The duty was in the bill already. This is a small lion, printed on what it cost.', 'Now four photographs. Do not smile. The last one smiled, and they sent him home.']), () => {});
    });
  }

  private photo(): void {
    const { world } = this;
    if (world.state.balanceInr < PHOTO_PRICE) return world.speak(`${rupees(PHOTO_PRICE)} for four photographs, and I do not have it on me.`, 3200);
    this.hands.start({ work: { verb: 'balance', seconds: 3 }, done: how => {
      world.apply(state => stampAt(state, 'photo', 10, PHOTO_PRICE));
      world.audio.cue('shutter');
      world.scene.cameras.main.flash(180, 255, 255, 255);
      world.speak(how === 'clean' ? 'I look like somebody who owns a drawer.' : 'My eyes are shut in three of them. In the fourth I look like my father, being told a price.', 4400);
    } });
  }

  private thumbs(): void {
    const { world } = this;
    this.hands.start({ work: { verb: 'catch', times: 2 }, done: how => {
      world.apply(state => stampAt(state, 'thumb', how === 'spoilt' ? 25 : 10));
      world.audio.cue('stamp');
      world.speak(how === 'spoilt' ? 'Smudged. Again. And again. The country now has seven of my thumbs.' : 'Left, right. My thumbs are blue. I waved at somebody, and he thought I was congratulating him.', 4600);
      this.gather();
    } });
  }

  /** Both of them have come. One of them has already gone for a glass of water. */
  private gather(): void {
    const { deal } = propertyOf(this.world.state);
    if (this.people.length || !deal || !['thumb', 'sign'].includes(this.next ?? '')) return;
    this.people.push(...witnesses(deal).map((id, i) => id in FRIENDS ? friend(this.world, id as FriendId, SHADE[i]) : person(this.world, i ? 'towel' : 'professor', SHADE[i])));
    if (this.next === 'sign' && !today(this.world.state, 'fetched')) this.wander();
  }

  private wander(): void {
    const away = this.people[1];
    if (!away) return;
    this.lost = away;
    this.world.scene.tweens.add({ targets: away.sprite, x: WATER.x, y: WATER.y, duration: 2400, onUpdate: () => away.sprite.setDepth(away.sprite.y) });
    away.feel('waiting');
  }

  private fetch(): void {
    const { world, lost } = this;
    const { deal } = propertyOf(world.state);
    if (!lost || !deal) return;
    this.lost = null;
    lost.feel(null);
    world.apply(state => note(advanceMinutes(state, 5), 'fetched'));
    world.shout('Is it time? He was telling me about his well. It is a very long well.', lost.sprite, witnessName(witnesses(deal)[1]), 4000);
    world.scene.tweens.add({ targets: lost.sprite, x: AT.records.x + 34, y: AT.records.y + 14, duration: 2600, onUpdate: () => lost.sprite.setDepth(lost.sprite.y) });
  }

  // --- The window ---

  private sign(): void {
    const { world } = this;
    const by = { at: AT.records, name: CLERK };
    if (this.lost) return void perform(world, lines(by, ['Two witnesses. I count one, and one glass of water.']), () => {});
    const price = hint(world.state);
    if (price === null) return this.file('wait');
    const mood = boldness(world.state, 'registry');
    const options: MenuOption[] = [
      { id: 'pay', label: `Put ${rupees(price)} in the file · 5 min`, icon: 'cash', disabled: world.state.balanceInr < price },
      { id: 'wait', label: 'Sit down until it is done · 75 min', icon: 'snooze' },
      { id: 'push', label: '“Everything is in it. I will wait here, and count with you.” · 40 min', icon: 'study' },
    ];
    world.menu({ title: `“${HINTS[mood].replace('{sum}', rupees(price))}”`, options }, id => this.file(id as 'pay' | 'wait' | 'push'), { cancel: null, from: { at: AT.records, speaker: CLERK } });
  }

  private file(way: 'pay' | 'wait' | 'push'): void {
    const { world } = this;
    pass(world, state => fileDeed(state, way), () => {
      world.audio.cue('stamp');
      const said: Record<typeof way, string[]> = {
        pay: ['There. Light as a feather.', '> It took four minutes. I am ashamed of how nice they were.'],
        wait: ['Number, name, floor. Yes. It is in order. How annoying.', '> I read every notice on the wall. One of them is about me.'],
        push: ['Page four, page five. Yes. You have done this before?', '> I have not. I only stood there with my hands open until there was nothing left to look for.'],
      };
      perform(world, lines({ at: AT.records, name: CLERK }, said[way]), () => this.finished());
    });
  }

  private finished(): void {
    const { world } = this;
    const { deal } = propertyOf(world.state);
    for (const each of this.people.splice(0)) each.leave(600);
    world.audio.cue('applause');
    const late = deal?.step === 'wait';
    world.hud({ type: 'card', card: {
      kicker: 'Registered, day ' + world.state.day, title: 'It has my name on it', lines: late
        ? [`The deed is real. The building is not, yet. Keys on day ${deal!.promised}, says the brochure.`, 'The brochure said that to somebody in 2011, too.']
        : ['Two blue thumbs, four bad photographs and a stamp with a lion.', 'Bittu is waiting at the front door with the keys. He has cleaned his sunglasses.'],
      icon: 'thumb', tone: 'gold', button: 'Fold it carefully',
    } });
  }

  update(dt: number): void {
    if (!this.people.length && this.next === 'sign') this.gather();
    for (const each of this.people) if (each !== this.lost) each.update(dt);
  }
}

// --- A tower that is nearly there ---

const BUILDER = { at: { x: 1040, y: 1884 }, name: 'Mr. Talwar Junior' } as const;

/** The site office of Sky 2, where there is always a date and it is always a good one. */
export class Site {
  private man: Bystander | null = null;

  constructor(private readonly world: World) {
    world.addSpot({
      id: 'homes-site', at: { x: BUILDER.at.x, y: BUILDER.at.y + 6 }, radius: 24, first: true, speaker: BUILDER.name,
      prompt: () => propertyOf(world.state).deal?.step === 'wait' ? 'Ask when it will be ready' : null, use: () => this.ask(),
    });
  }

  private ask(): void {
    const { world } = this;
    const { deal } = propertyOf(world.state);
    if (!deal) return;
    const { day } = world.state;
    if (day <= deal.promised) return this.say(['“Soon” is such a small word. We prefer “very soon”.', `It says day ${deal.promised} here, in gold.`]);
    const options: MenuOption[] = [
      { id: 'ask', label: 'Ask politely, alone', icon: 'next' },
      { id: 'unite', label: 'Come back with the other forty buyers · 60 min', icon: 'heart', disabled: deal.united },
      { id: 'refund', label: `Ask for all of it back, by law · ${rupees(deal.price)}`, icon: 'cash', disabled: day < deal.promised + 7 },
    ];
    world.menu({ title: `${day - deal.promised} ${day - deal.promised === 1 ? 'day' : 'days'} late. There is a biscuit on the desk, and he is looking at it for you.`, options }, id => this.answer(id), { cancel: 'Leave it', from: { at: BUILDER.at, speaker: BUILDER.name } });
  }

  private answer(id: string): void {
    const { world } = this;
    if (id === 'ask') return this.say(['Rain. Then sand. Then a festival. Now there is a small question about the lift, and a large one about the stairs.', '> He gave me a calendar. It is last year’s.']);
    if (id === 'unite') return pass(world, state => unite(advanceMinutes(state, 60)), () => {
      world.audio.cue('cheer');
      this.say(['Forty? In my office? Please, there are only two biscuits.', `> Mrs. Pillai read him the law from her handbag. It is a real date now: day ${propertyOf(world.state).deal!.readyOn}. And ₹100 for every day until then.`]);
    });
    world.apply(refund);
    world.audio.play('cash');
    this.say(['Nobody has ever read me that page before.', '> All of it, and the bank is paid. I have no flat, and no hole with a flat’s name on it.']);
  }

  private say(texts: string[]): void {
    const spoken: Line[] = lines(BUILDER, texts);
    perform(this.world, spoken, () => {});
  }

  update(dt: number): void {
    const here = propertyOf(this.world.state).deal?.step === 'wait';
    if (here && !this.man) this.man = person(this.world, 'vikram', BUILDER.at);
    if (!here && this.man) { this.man.destroy(); this.man = null; }
    this.man?.update(dt);
  }
}
