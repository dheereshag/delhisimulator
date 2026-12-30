import { rupees } from '../../format.ts';
import { did, everDid } from '../../life/garage.ts';
import { modelOf, paintOf } from '../../life/garage/catalogue.ts';
import { faultOf, LOOKS, type FaultId, type LookId } from '../../life/garage/faults.ts';
import { lookAt, LOOK_IDS, LOOKS_ALLOWED, lotStock, usedSheet, type UsedOne } from '../../life/garage/used.ts';
import { PLACES } from '../../places.ts';
import type { World } from '../world.ts';
import type { Desk } from './desk.ts';
import { face, stand } from './people.ts';
import { Clutter, Standing } from './props.ts';

const BAYS = [{ x: 1927, y: 1712 }, { x: 1989, y: 1712 }, { x: 1927, y: 1760 }] as const;
const HOURS = { open: 9 * 60, close: 20 * 60 } as const;
const SEEN_FROM = 620;
/** Firoz gives away more than anybody, because he has asked for more than anybody. */
const ROOM = 0.09;

const HELLO = [
  'Welcome to Second Love. Nobody comes here first. The best people come here second.',
  'Ask me anything. I will answer something.',
  'I was a poet. Then I had children. Now I am a poet with a deposit.',
];

/** Second Love Motors: three vehicles with a past, a hut, and Firoz. */
export class Lot {
  private readonly clutter: Clutter;
  private firoz: Phaser.GameObjects.Image | null = null;
  private week = -1;
  private greeted = false;
  /** What has been looked at this visit, by vehicle. */
  private readonly looked = new Map<string, LookId[]>();

  constructor(private readonly world: World, private readonly desk: Desk, private readonly sold: (key: string) => void) {
    this.clutter = new Clutter(world);
  }

  private get open(): boolean {
    const { minuteOfDay } = this.world.state;
    return minuteOfDay >= HOURS.open && minuteOfDay < HOURS.close;
  }

  update(): void {
    const { player } = this.world;
    const { door } = PLACES.used;
    const away = Math.hypot(player.x - door.x, player.y - door.y);
    if (away > SEEN_FROM) return;
    const week = Math.floor((this.world.state.day - 1) / 7);
    if (week !== this.week) this.stock(week);
    this.firoz!.setVisible(this.open);
    if (away > 170) return;
    face(this.firoz!, player);
    if (this.greeted || !this.open) return;
    this.greeted = true;
    this.world.shout(HELLO[this.world.state.day % HELLO.length], this.firoz!, 'Firoz', 4600);
  }

  private stock(week: number): void {
    this.week = week;
    this.clutter.clear();
    const { world } = this;
    const { door } = PLACES.used;
    this.firoz = this.clutter.image(stand(world, 'firoz', { x: door.x - 34, y: door.y + 6 }));
    this.clutter.spot({ id: 'firoz', prompt: () => this.open ? 'Talk to Firoz' : null, radius: 26, at: this.firoz, speaker: 'Firoz', use: () => world.speak(`"${HELLO[(world.state.day + 1) % HELLO.length]}"`, 4000) });
    lotStock(world.state.day).forEach((one, i) => { if (!everDid(world.state, `sold:${one.id}`)) this.stand(one, i); });
  }

  private stand(one: UsedOne, bay: number): void {
    const { clutter, world } = this;
    const at = BAYS[bay];
    clutter.image(new Standing(world, one.model, one.paint, at, bay % 2 ? Math.PI * 0.85 : Math.PI * 0.15).image);
    const wide = modelOf(one.model).wheels === 4 ? 44 : 20;
    clutter.wall(at.x - wide / 2, at.y - 7, wide, 12);
    clutter.spot({ id: one.id, prompt: () => this.open ? `Look at the ${modelOf(one.model).name}` : null, radius: wide / 2 + 18, at, speaker: 'Firoz', use: () => this.menu(one, `"${one.verse}"`) });
  }

  private menu(one: UsedOne, title: string): void {
    const seen = this.looked.get(one.id) ?? [];
    const { name } = modelOf(one.model);
    const left = LOOKS_ALLOWED - seen.length;
    const offended = this.desk.offended('used');
    this.world.menu({
      title,
      options: [
        ...(left > 0 ? LOOK_IDS.filter(id => !seen.includes(id)).map(id => ({ id, label: LOOKS[id], icon: id === 'paint' ? 'magnet' as const : 'spanner' as const })) : []),
        { id: 'price', label: offended ? 'Firoz is writing something sad about you' : `Ask about the price. The card says ${rupees(one.price)}`, icon: 'pricetag', disabled: offended },
      ],
    }, id => id === 'price' ? this.price(one, name) : this.inspect(one, id as LookId), { cancel: 'Walk on' });
  }

  private inspect(one: UsedOne, look: LookId): void {
    const seen = [...this.looked.get(one.id) ?? [], look];
    this.looked.set(one.id, seen);
    const { words, faults } = lookAt(one, look);
    this.world.audio.cue(faults.length ? 'clank' : 'tick', { volume: 0.07 });
    const left = LOOKS_ALLOWED - seen.length;
    this.menu(one, `${words} ${left ? '' : 'Firoz closes everything that opens, gently, and offers you tea.'}`.trim());
  }

  private found(one: UsedOne): FaultId[] {
    return (this.looked.get(one.id) ?? []).flatMap(look => lookAt(one, look).faults);
  }

  private price(one: UsedOne, name: string): void {
    const { model, paint, faults, km } = one;
    const found = this.found(one);
    this.desk.open({
      id: `${one.id}:${found.length}`,
      title: `${name}, ${paintOf(model, paint).name}`, shop: 'used', seller: 'Firoz',
      greeting: found.length ? `You have been under the seat. I respect that. ${found.map(id => faultOf(id).name).join('. ')}. Yes. So.` : 'A price is only a feeling with numbers in it.',
      lines: usedSheet(one, found), room: Math.round(one.price * ROOM / 10) * 10,
      goods: { model, paint, from: 'used', faults, km },
      done: key => {
        if (!key) return this.world.shout('Go. She will ask about you. I will say you were busy.', this.firoz!, 'Firoz', 3600);
        this.world.apply(state => did(state, `sold:${one.id}`));
        this.week = -1;
        this.sold(key);
      },
    });
  }

  destroy(): void {
    this.clutter.clear();
  }
}
