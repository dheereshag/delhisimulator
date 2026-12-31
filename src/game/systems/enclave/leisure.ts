import type Phaser from 'phaser';
import { place } from '../../art/enclave/plan.ts';
import { rupees } from '../../format.ts';
import { did, didIt, enclaveOf, everDid, patchEnclave } from '../../life/enclave.ts';
import { stage } from '../../life/enclave/stories.ts';
import { affords, type Effects } from '../../life/effects.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { personFrame } from '../../walkers.ts';
import type { World } from '../world.ts';
import { pass } from '../office/script.ts';
import { Figure } from './figure.ts';
import type { Rooms } from './rooms.ts';
import { converse, feel, type Speaker } from './script.ts';
import type { Talk } from './talk.ts';

const PRICES = { loaf: 260, water: 90, spa: 1200, juice: 350, apple: 20, coffee: 500 } as const;
const TRUST = 5;
/** Once round the paddock, on the plan. */
const RIDE = [{ x: 1664, y: 352 }, { x: 1664, y: 386 }, { x: 1764, y: 386 }, { x: 1764, y: 352 }, { x: 1704, y: 352 }] as const;
/** How high up it is, which is higher than it looks. */
const SEAT = 15;
const GRAZE = { x: 1722, y: 362 } as const;

const MEETINGS: readonly (readonly string[])[] = [
  ['Flat hand. Flat. He does not know where you end and the apple starts.', '> He is looking at me.', 'He looks at everybody. He is trying to remember whether you owe him.'],
  ['He came to the fence. He does not come to the fence. He sends his ears.'],
  ['Talk to him. About anything. He likes prices.', '> Onions are at sixty.', 'You see? He is shocked.'],
  ['He put his head on your shoulder. That is eleven thousand rupees of head an hour, for the others.'],
  ['He trusts you. I would have that written down, but he ate the book.', 'Come tomorrow, and get on.'],
];

/** Things that cost too much and are sometimes worth it. */
export class Leisure {
  private readonly horse: Figure;
  private riding = false;

  constructor(private readonly world: World, private readonly talk: Talk, private readonly rooms: Rooms) {
    this.horse = new Figure(world, 'horse', place(GRAZE), true).stand(3, 'left');
    this.meals();
    this.stable();
    this.views();
  }

  private readonly can = (cost: number) => (state: SimState): boolean => affords(state, { cash: -cost });

  private spend(id: string, cost: number, minutes: number, effects: Effects, then: () => void): void {
    // Paid first: a bill that comes at midnight finds the money already gone.
    feel(this.world, { cash: -cost }, state => did(state, id));
    pass(this.world, state => advanceMinutes(state, minutes), () => {
      feel(this.world, effects);
      then();
    });
  }

  // --- Eating, soaking, sitting ---

  private meals(): void {
    const { can } = this;
    this.talk.offer(
      { id: 'loaf', who: 'nandini', icon: 'loaf', label: () => `A loaf to take home, ${rupees(PRICES.loaf)}`, when: can(PRICES.loaf), run: by => this.loaf(by) },
      { id: 'coffee', who: 'nandini', icon: 'tea', label: () => `Coffee at a table, ${rupees(PRICES.coffee)}`, when: state => can(PRICES.coffee)(state) && !didIt(state, 'coffee'), run: by => this.coffee(by) },
      { id: 'water', who: 'percival', icon: 'spoon', label: () => `Only water, ${rupees(PRICES.water)}`, when: state => can(PRICES.water)(state) && !didIt(state, 'water'), run: by => this.water(by) },
      { id: 'spa', who: 'ines', icon: 'heart', label: () => `An hour of nothing, ${rupees(PRICES.spa)}`, when: state => can(PRICES.spa)(state) && !didIt(state, 'spa'), run: by => this.spa(by) },
      { id: 'juice', who: 'sol', icon: 'juice', label: () => `Something cold with a leaf in it, ${rupees(PRICES.juice)}`, when: state => can(PRICES.juice)(state) && !didIt(state, 'juice'), run: by => this.juice(by) },
      { id: 'watering', who: 'shirin', icon: 'orchid', label: () => 'Help with the watering', when: state => this.rooms.room === 'glasshouse' && stage(state, 'orchids') >= 2 && !didIt(state, 'watering'), run: by => this.watering(by) },
    );
  }

  private loaf(by: Speaker): void {
    const first = !everDid(this.world.state, 'loaf');
    feel(this.world, { cash: -PRICES.loaf, groceries: 2, fun: 2 }, state => did(state, 'loaf'));
    converse(this.world, first
      ? ['This is Montgomery. He is a sourdough, and he has been through a great deal.', '> Is he sliced?', 'You would slice Montgomery?']
      : ['Take Isabella. She is best on the second day, like most people.'], by);
  }

  private coffee(by: Speaker): void {
    this.spend('coffee', PRICES.coffee, 30, { energy: 14, fun: 5 }, () => converse(this.world, ['> Kanta could buy a hundred glasses of tea for this.', 'Everybody who comes from somewhere says that. Then they sit a bit longer.', 'I still count it too.'], by));
  }

  private water(by: Speaker): void {
    feel(this.world, { cash: -PRICES.water, energy: 2 }, state => did(state, 'water'));
    converse(this.world, ['Still, sparkling, or a cloud from Norway?', '> From the tap?', 'From the… I shall ask whether we have one.', 'It turns out that we do, sir. Behind the cooks. They say that it is excellent.'], by);
  }

  private spa(by: Speaker): void {
    converse(this.world, ['Lie down. Think of nothing. Tell me when you have it.', 'Now breathe with the bowl. Only when it is in the middle.'], by, () => this.talk.hands.start({
      work: { verb: 'catch', times: 4 }, done: how => this.spend('spa', PRICES.spa, 60, how === 'spoilt' ? { energy: 18, hp: 4, fun: 6 } : { energy: 34, hp: 8, fun: 12, mood: 'happy' }, () => {
        this.world.apply(state => ({ ...state, hygiene: { ...state.hygiene, cleanUntil: Math.max(state.hygiene.cleanUntil, (state.day - 1) * 1440 + state.minuteOfDay + 720) } }));
        converse(this.world, how === 'spoilt' ? ['You were thinking about your scooter. The oil noticed.'] : ['You fell asleep, and said, left a bit, you will scrape it. Twice.'], by);
      }),
    }));
  }

  private juice(by: Speaker): void {
    this.spend('juice', PRICES.juice, 20, { fun: 9, energy: 6, hp: 2 }, () => converse(this.world, ['It is orange. Between us. It has a long name and a short recipe.', 'Take it to the rail. That is what you have paid for.'], by));
  }

  private watering(by: Speaker): void {
    this.talk.hands.start({
      work: { verb: 'catch', times: 3 }, done: how => {
        feel(this.world, { fun: 4, energy: -2, xp: { charm: 3 } }, state => did(state, 'watering'));
        this.world.shout(how === 'spoilt' ? 'Mr. Pinto has had enough for both of you. He forgives.' : 'They stand up straighter when you come. I have said so to nobody but them.', by.at, by.name, 4000);
      },
    });
  }

  // --- The roof ---

  private views(): void {
    this.rooms.add(
      { room: 'palmyra', id: 'lift', at: { x: 340, y: 108 }, prompt: ({ minuteOfDay }) => minuteOfDay >= 1020 ? 'Take the lift to the roof' : 'The roof opens at five', use: () => { if (this.world.state.minuteOfDay >= 1020) this.rooms.enter('rooftop'); } },
      { room: 'rooftop', id: 'rail', at: { x: 340, y: 122 }, radius: 40, prompt: () => 'Look at the city', use: () => this.look() },
      { room: 'arcade', id: 'cold', at: { x: 340, y: 196 }, prompt: state => didIt(state, 'cold') ? null : 'Sit in the cold air, which is free', use: () => this.coolOff() },
    );
  }

  /** From up here the place he comes from is one dark gap between two streets, and he finds it at once. */
  private look(): void {
    const { state, player } = this.world;
    if (didIt(state, 'view')) return this.world.speak('Still there. Third gap from the water tank.', 3200);
    const first = !everDid(state, 'view');
    const me = { name: 'Aman', at: player };
    const script = first
      ? ['> You can see everything. The ring road, the towers, the metro like a small zip.', '> And there is one gap with no street lamps in it.', '> That is mine.', '> Kanta will have put the chairs out by now. Somebody is losing at cards and calling it bad light.', '> It is very quiet up here.']
      : ['> Somebody has turned on a bulb. That will be Qadir, or the owl.'];
    converse(this.world, script, me, () => first ? this.homesick() : feel(this.world, { fun: 4 }, now => did(now, 'view')));
  }

  private homesick(): void {
    this.world.menu({ title: 'The ice in the glass is making more noise than the whole street', options: [
      { id: 'stay', label: 'Stay a little. It is beautiful, and that is allowed.', icon: 'juice' }, { id: 'home', label: 'Finish the glass and go home', icon: 'soc-tea' },
    ] }, id => {
      feel(this.world, id === 'stay' ? { fun: 10, energy: 4 } : { fun: 8, mood: 'happy' }, state => did(state, 'view'));
      if (id === 'stay') return this.world.speak('Ten more minutes. Then the lift, and then the noise.', 3600);
      this.rooms.leaveEntirely();
      this.world.speak('Three streets of silence, and then somebody shouting about a bucket. Good.', 4200);
    }, { cancel: null });
  }

  private coolOff(): void {
    pass(this.world, state => advanceMinutes(state, 15), () => {
      feel(this.world, { energy: 5, hp: 1 }, state => did(state, 'cold'));
      this.world.speak('Nineteen degrees. I can feel each of my ears.', 3200);
    });
  }

  // --- Tax Refund ---

  private stable(): void {
    this.talk.offer(
      { id: 'apple', who: 'devi', icon: 'horse', label: () => `Give him an apple, ${rupees(PRICES.apple)}`, when: state => enclaveOf(state).trust < TRUST && !didIt(state, 'horse') && this.can(PRICES.apple)(state), run: by => this.apple(by) },
      { id: 'ride', who: 'devi', icon: 'horse', label: () => 'Ride him once round', when: state => enclaveOf(state).trust >= TRUST && !didIt(state, 'horse') && !state.riding, run: by => this.ride(by) },
    );
  }

  private apple(by: Speaker): void {
    const { trust } = enclaveOf(this.world.state);
    this.talk.hands.start({
      work: { verb: 'creep', seconds: 2 }, done: how => {
        const calm = how === 'clean';
        this.world.audio.cue('crunch', { volume: 0.12 });
        feel(this.world, { cash: -PRICES.apple, fun: 5, stats: { petted: 1 } }, state => patchEnclave(did(state, 'horse'), { trust: Math.min(TRUST, enclaveOf(state).trust + Number(calm)) }));
        converse(this.world, calm ? MEETINGS[trust] : ['Too fast. He took the apple and kept the sleeve.', 'Tomorrow he will have forgotten. He is very generous that way.'], by);
      },
    });
  }

  private ride(by: Speaker): void {
    const { player } = this.world;
    const { x, y } = player;
    this.riding = true;
    this.world.occupy(true);
    this.horse.stand(null, 'left').go(RIDE, 46, () => {
      this.riding = false;
      this.world.teleport(x, y);
      this.world.occupy(false);
      this.graze();
      feel(this.world, { fun: 14, xp: { riding: 8 }, mood: 'happy' }, state => did(did(state, 'horse'), 'rode'));
      converse(this.world, ['Very good. You only shouted once.', '> Where are the brakes?', 'He is the brakes.'], by);
    });
  }

  private graze(): void {
    this.horse.put(place(GRAZE)).stand(3, 'left');
  }

  update(dt: number): void {
    this.horse.update(dt);
    if (!this.riding) return;
    if (this.horse.walking) this.saddle(this.horse.at);
  }

  private saddle(horse: Phaser.GameObjects.Image): void {
    const step = Math.floor(this.world.scene.time.now / 190) % 2;
    horse.setFrame('horse:' + (4 + step)).setOrigin(0.5, 1);
    // The camera follows him, and he is on the horse.
    this.world.player.setPosition(horse.x + (horse.flipX ? 4 : -4), horse.y - SEAT - step).setDepth(horse.y + 0.5)
      .setFrame(personFrame(horse.flipX ? 'left' : 'right', 0));
  }
}
