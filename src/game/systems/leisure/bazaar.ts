import { rupees } from '../../format.ts';
import {
  askFor, bazaarOpen, buyWare, haggle, labelOf, lastWord, moodRoll, openHaggle, remembered, TACTICS, waresAt, wordOn, type Haggle, type Pitch, type Tactic, type Ware,
} from '../../life/treats/bazaar.ts';
import { treatsOf } from '../../life/treats/state.ts';
import { restyle } from '../../life/body.ts';
import type { IconId } from '../../art/icons.ts';
import type { MenuOption } from '../../types.ts';
import { remember } from '../crowd/notice.ts';
import type { World } from '../world.ts';
import { onFoot, pick, quote } from './kit.ts';
import { MOOD_SIGNS, SELLERS, TACTIC_LABELS, WENT } from './lines.ts';
import { PITCHES } from './spots.ts';

const PROMPTS: Record<Pitch, string> = { clothes: 'Look at the T-shirts', old: 'Look at the second-hand things', season: 'Look at the things for this weather' };
const TACTIC_ICONS: Record<Tactic, IconId> = { praise: 'eye', flaw: 'tr-tag', sit: 'tea', cash: 'cash', walk: 'walk' };
const SHOWN = 6;

const iconOf = (ware: Ware): IconId => ware.kind === 'shirt' ? `shirt-${ware.id}` as IconId : ware.kind === 'gear' ? ware.id as IconId : 'tr-tag';

/** Sundays between the ring road and the avenue. Every price is a question, and the answer is in the seller's face. */
export class Bazaar {
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
    for (const pitch of Object.keys(PITCHES) as Pitch[]) {
      world.addSpot({ id: 'bazaar-' + pitch, speaker: SELLERS[pitch].name, radius: 20, at: PITCHES[pitch], prompt: () => bazaarOpen(world.state) && onFoot(world.state) ? PROMPTS[pitch] : null, use: () => this.browse(pitch) });
    }
  }

  private browse(pitch: Pitch): void {
    const { world } = this;
    const { hello, none } = SELLERS[pitch];
    const wares = waresAt(world.state, pitch).slice(0, SHOWN);
    if (!wares.length) return world.speak(quote(none), 3600);
    if (remember(world, 'haggling')) world.toast('The first price is a question', { text: 'Watch what he does before you say anything. A proud man, a tired man and a man in a hurry want different things.', icon: 'tr-tag' });
    const options = wares.map((ware, i): MenuOption => ({ id: String(i), label: `${labelOf(ware)} · ${this.asks(ware)}`, icon: iconOf(ware), disabled: wordOn(world.state, ware) === 0 }));
    world.menu({ title: quote(hello), options }, id => this.start(pitch, wares[Number(id)]), { cancel: 'Looking is free' });
  }

  private start(pitch: Pitch, ware: Ware): void {
    const { state } = this.world;
    const said = wordOn(state, ware);
    this.talk(pitch, ware, said ? lastWord(askFor(state, ware), said) : openHaggle(askFor(state, ware), moodRoll(state, ware)));
  }

  private asks(ware: Ware): string {
    const { state } = this.world;
    const said = wordOn(state, ware);
    if (said === 0) return 'not for you, not today';
    return said ? `his last word was ${rupees(said)}` : `he says ${rupees(askFor(state, ware))}`;
  }

  private leave(ware: Ware, now: Haggle): void {
    this.world.apply(state => remembered(state, ware, now));
  }

  // --- Back and forth ---

  private talk(pitch: Pitch, ware: Ware, now: Haggle): void {
    const { world } = this;
    const { state } = world;
    const broke = state.balanceInr < now.price;
    const answer = now.last ? WENT[now.last.tactic][now.last.went] : '';
    if (now.over === 'gone') {
      this.leave(ware, now);
      return world.speak(quote(answer), 3400);
    }
    const [sign, words] = pick(MOOD_SIGNS[now.mood], now.left + state.day);
    const title = now.over === 'closed' ? `${quote(`${answer} ${rupees(now.price)}. That is my last word.`.trim())}` : `${answer ? `“${answer}” ` : ''}${sign} “${words}”`;
    const options: MenuOption[] = [{ id: 'take', label: `Take it · ${rupees(now.price)}${now.price < now.ask ? ` instead of ${rupees(now.ask)}` : ''}${broke ? ' · not enough money' : ''}`, icon: 'cash', disabled: broke }];
    if (now.over === 'no') for (const tactic of TACTICS) options.push({ id: tactic, label: TACTIC_LABELS[tactic], icon: TACTIC_ICONS[tactic] });
    world.menu({ title, options }, id => id === 'take' ? this.take(ware, now) : this.talk(pitch, ware, haggle(now, id as Tactic, Math.random())), { cancel: 'Leave it', onCancel: () => this.leave(ware, now) });
  }

  private take(ware: Ware, deal: Haggle): void {
    const { world } = this;
    const { price, ask } = deal;
    world.apply(state => buyWare(state, ware, deal));
    world.audio.play('cash');
    world.float(`−${rupees(price)}`, 'bad', { x: world.player.x + 24, y: world.player.y + 14 });
    const { saved } = treatsOf(world.state).bazaar;
    if (ask > price) world.toast(`${rupees(ask - price)} talked off the price`, { text: `${rupees(saved)} in all your Sundays. Charm goes up.`, tone: 'good', icon: 'tr-tag' });
    if (ware.kind === 'item') return world.speak('A boy with a handcart takes it to my door. He was already on his way.', 3800);
    if (ware.kind === 'shirt') return this.wear(ware.id);
    world.speak('Bought before I needed it. I am becoming my father.', 3400);
  }

  private wear(shirt: number): void {
    const { world } = this;
    if (world.state.outfit !== 'casual') return world.speak('Into the bag. It is waiting for me next to the mirror.', 3400);
    world.menu({ title: 'It is still warm from the sun.', options: [{ id: 'on', label: 'Put it on now', icon: `shirt-${shirt}` as IconId }] }, () => {
      world.apply(state => restyle(state, { shirt }));
      world.audio.cue('pop');
    }, { cancel: 'Into the bag' });
  }
}
