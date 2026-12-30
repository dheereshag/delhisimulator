import type { Card } from '../../bridge.ts';
import type { MinigameResult } from '../../minigames/base.ts';
import { FLYERS, FRIENDLY, type Flyer } from '../../minigames/kite/rivals.ts';
import { CUP_CUTS, type KiteRound, type RoundMode } from '../../minigames/kite/rounds.ts';
import {
  BREEZES, breezeOn, burySpool, chooseKite, chooseLine, chosenKite, chosenLine, eveningPool, grounded, inStock, KITES, LINES, ownsLine, paidToday, poolOf,
  rackOf, roofsFull, settleCup, settleEvening, settleRound, type KiteId, type LineId, type Outcome,
} from '../../life/kites.ts';
import { takeIn } from '../../life/rooftop.ts';
import type { MenuOption, SimState } from '../../types.ts';
import type { World } from '../world.ts';
import { LOSSES, WINS } from './lines.ts';

const TOP = FLYERS.length;
/** Milliseconds until the picture is back after a round, or after time has passed. */
const DAWNS = 900;

function outcomeOf({ finished, won, extra = {} }: MinigameResult): Outcome {
  return { finished, won, cuts: extra.cuts ?? 0, caught: extra.caught ?? 0, lost: extra.lost ?? 0 };
}

const kiteLabel = (state: SimState, id: KiteId): string => id === 'akhbar' ? KITES[id].label : `${KITES[id].label} ×${inStock(state, id)}`;

/** The tin trunk on the roof: who to fly against, with what, and how it went. */
export class Trunk {
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  open(): void {
    const { state } = this.world;
    const { day, life: { records: { kiteTier } } } = state;
    this.world.menu({ title: `Kites · ${BREEZES[breezeOn(day)]}`, options: [
      ...this.opponent(state, kiteTier),
      ...(roofsFull(day) ? [{ id: 'cup', label: `Independence Day cup · ${CUP_CUTS} cuts · 30 min`, icon: 'trophy' as const }] : []),
      { id: 'evening', label: `Fly against everybody · 40 min${paidToday(state) ? '' : ` · ₹${eveningPool(1)} a cut`}`, icon: 'kite' },
      ...(kiteTier > 0 ? [{ id: 'again', label: 'Somebody I have beaten', icon: 'kite' as const }] : []),
      { id: 'kite', label: `Kite · ${kiteLabel(state, chosenKite(state))}`, icon: 'kite' },
      { id: 'line', label: `Line · ${LINES[chosenLine(state)].label}`, icon: 'spool' },
    ] }, id => this.choose(id), { cancel: 'Close the trunk' });
  }

  private opponent(state: SimState, tier: number): MenuOption[] {
    const next = FLYERS[tier];
    if (!next) return [];
    const pool = paidToday(state) ? 'for the honour' : `pool ₹${poolOf(tier, state.day)}`;
    return [{ id: 'next', label: `${next.name}, ${next.who} · 30 min · ${pool}`, icon: 'trophy' }];
  }

  private choose(id: string): void {
    if (id === 'kite') return this.pickKite();
    if (id === 'line') return this.pickLine();
    const no = grounded(this.world.state);
    if (no) return this.world.speak(no, 2800);
    if (id === 'again') return this.pickRival();
    this.fly(id === 'next' ? 'ladder' : id as RoundMode, this.world.state.life.records.kiteTier);
  }

  private pickRival(): void {
    const beaten = FLYERS.slice(0, this.world.state.life.records.kiteTier).reverse();
    this.world.menu({ title: 'Who wants another?', options: beaten.map(({ id, name, who, since = who }) => ({ id, label: `${name}, ${since}`, icon: 'kite' as const })) },
      id => this.fly('ladder', FLYERS.findIndex(flyer => flyer.id === id)), { cancel: 'Back', onCancel: () => this.open() });
  }

  private pickKite(): void {
    const { state } = this.world;
    const options = (Object.keys(KITES) as KiteId[]).filter(id => inStock(state, id) > 0)
      .map(id => ({ id, label: `${kiteLabel(state, id)} · ${KITES[id].blurb}`, icon: 'kite' as const }));
    this.world.menu({ title: 'Which one goes up?', options }, (id) => { this.world.apply(now => chooseKite(now, id as KiteId)); this.open(); }, { cancel: 'Back', onCancel: () => this.open() });
  }

  private pickLine(): void {
    const { state } = this.world;
    const options = (Object.keys(LINES) as LineId[]).filter(id => ownsLine(state, id))
      .map(id => ({ id, label: `${LINES[id].label} · ${LINES[id].blurb}`, icon: 'spool' as const }));
    this.world.menu({ title: 'Which line?', options }, (id) => { this.world.apply(now => chooseLine(now, id as LineId)); this.open(); }, { cancel: 'Back', onCancel: () => this.open() });
  }

  // --- Up and down again ---

  fly(mode: RoundMode, tier: number, after: (outcome: Outcome) => void = () => {}): void {
    const { state, player } = this.world;
    const { records, radio } = state.life;
    const place = Math.min(tier, TOP - 1);
    const round: KiteRound = {
      mode, tier: place, rack: rackOf(state), line: chosenLine(state), texture: player.texture.key,
      lesson: records.kiteTier === 0 && !state.life.stats.kitesCut, music: !radio.station,
    };
    this.world.play('kite', { ...round }, (result) => {
      const outcome = outcomeOf(result);
      if (result.extra?.snagged) this.bird(place, outcome);
      else if (mode === 'ladder') this.ladder(place, outcome);
      else if (mode === 'cup') this.cup(outcome);
      else this.everybody(outcome);
      after(outcome);
    });
  }

  private ladder(tier: number, outcome: Outcome): void {
    const { world } = this;
    const flyer = FLYERS[tier];
    const before = world.state;
    world.apply(state => settleRound(state, tier, outcome, FRIENDLY[flyer.id]));
    if (!outcome.finished) return world.speak('Called down for dinner. That is my story.', 2600);
    this.pay(before);
    const climbed = world.state.life.records.kiteTier > before.life.records.kiteTier;
    if (climbed && tier === TOP - 1) return this.legend(flyer);
    if (climbed) this.promoted(tier);
    else world.speak(outcome.won ? 'Still got it. Whatever it is.' : `${flyer.name} ${LOSSES[(world.state.day + tier) % LOSSES.length]}`, 3400);
  }

  private pay(before: SimState): void {
    const cash = this.world.state.balanceInr - before.balanceInr;
    if (cash <= 0) return;
    this.world.audio.play('cash');
    this.world.float(`+₹${cash}`, 'good');
  }

  private promoted(tier: number): void {
    const next = FLYERS[tier + 1];
    this.world.audio.cue('level-up', { volume: 0.12 });
    this.world.toast(`You beat ${FLYERS[tier].name}`, { text: `Next on the roofs: ${next.name}, ${next.who}.`, tone: 'gold', icon: 'trophy' });
    this.world.speak(WINS[tier], 4200);
  }

  /** Twenty-seven years of not losing, and then an ordinary evening. */
  private legend({ says }: Flyer): void {
    this.world.audio.cue('applause', { volume: 0.18 });
    this.card({
      title: 'Uncle Harish has lost', kicker: 'First time since February 1998', icon: 'trophy', tone: 'gold', button: 'Go over and thank him',
      lines: [
        `“${says[2]}”`,
        'He wound his line in slowly, the way other people fold a flag. Then he sent Neha across with a plate of hot sweets and his old spool holder, worn smooth on one side.',
        'Fourteen roofs were clapping. I did not know fourteen roofs knew my name.',
      ],
    });
  }

  private everybody(outcome: Outcome): void {
    const { world } = this;
    const before = world.state;
    const best = before.life.records.kiteStreak;
    world.apply(state => settleEvening(state, outcome));
    if (!outcome.finished) return world.speak('Enough. My neck has a new angle.', 2600);
    this.pay(before);
    if (outcome.cuts > best) world.toast(outcome.cuts === 1 ? 'One kite in one evening' : `${outcome.cuts} kites in one evening`, { text: best ? `Your old best was ${best}.` : 'The neighbourhood has started counting.', tone: 'gold', icon: 'kite' });
    else world.speak(outcome.cuts ? `${outcome.cuts} cut. My best is ${best}. My neck is 81 years old.` : 'Nobody cut. Everybody was very nice about it, which is worse.', 3600);
  }

  private cup(outcome: Outcome): void {
    const { world } = this;
    const before = world.state;
    world.apply(state => settleCup(state, outcome));
    this.pay(before);
    if (outcome.finished) world.scene.events.emit('terrace:cup', outcome);
    if (!outcome.won) return world.speak(outcome.finished ? 'Not this year. There were forty kites up and every one was somebody’s best.' : 'Freedom also means going down for snacks.', 3400);
    world.audio.cue('applause', { volume: 0.18 });
    world.toast('The neighbourhood cup is yours', { text: 'It is a steel glass with a ribbon. You have never owned anything better.', tone: 'gold', icon: 'trophy' });
  }

  // --- The shiny spool ---

  /** It cut everything. Then it cut something that was not flying for fun. */
  private bird(tier: number, outcome: Outcome): void {
    const { world } = this;
    world.apply(state => burySpool(settleRound(state, tier, { ...outcome, finished: false })));
    world.menu({
      title: 'A pigeon came down on the parapet with my line round its wing. It is not bleeding. It is looking at me.',
      options: [{ id: 'help', label: 'Hold it in a towel and cut the line away · 45 min', icon: 'pigeon' }],
    }, () => this.untangle(), { cancel: null });
  }

  private untangle(): void {
    const { world } = this;
    world.pass(takeIn, () => this.card({
      title: 'Forty-five minutes', icon: 'pigeon', tone: 'info', button: 'Good night, you',
      lines: [
        'Neha ran down her stairs and up ours with nail scissors, and did not say one word about the spool. That was worse than words.',
        'It has two feathers less and a strong heart. My shoebox has a tenant for the night.',
        'The spool is in four pieces in the bin. My fingers have the cuts to prove what it was.',
      ],
    }));
  }

  /** A card stops everything, so it waits until the picture is back. */
  private card(card: Card): void {
    this.world.scene.time.delayedCall(DAWNS, () => this.world.hud({ type: 'card', card }));
  }
}
