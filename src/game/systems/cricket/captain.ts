import { CHAI, canBet, champion, ladder, moveStake, optionsFor, prizeFor, records, settleGame, stakeOf, stopped, tooTired, type Fixture, type Report } from '../../life/cricket.ts';
import type { MinigameResult } from '../../minigames/base.ts';
import type { Mode } from '../../minigames/cricket/contest.ts';
import { propose, RULES, settle, type RuleId } from '../../minigames/cricket/rules.ts';
import { SIDES, sideAt, TOP } from '../../minigames/cricket/teams.ts';
import type { MenuOption } from '../../types.ts';
import { rupees } from '../../format.ts';
import type { World } from '../world.ts';
import { AFTER, ALONE, CARD, LEFT, PROMOTED } from './lines.ts';

type After = (report: Report, result: MinigameResult) => void;

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const reward = (cash: number): string => cash ? `win ${rupees(cash)}` : 'today’s prize is won';

/** Rohit, who asks whether you are playing and does not wait for the answer. */
export class Captain {
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  // --- Before the match ---

  /** The team is here: matches, chases and practice. */
  meet(): void {
    const { state } = this.world;
    if (!records(state).cricketTaught) return this.newcomer();
    const tier = ladder(state);
    const { name, scout } = sideAt(tier);
    const beaten = records(state).cricketTier;
    this.world.menu({ title: `“${tier === TOP && !champion(state) ? 'Sector 9 never play friendlies. Today they are.' : `${name} are here.`} ${scout}”`, options: [
      this.offer('match', tier, `${name} · two overs each · 30 min`, 'bat'),
      this.offer('chase', tier, 'Quick chase · one over · 12 min', 'bat'),
      ...(beaten > 0 ? [{ id: 'again', label: 'Somebody we have beaten', icon: 'trophy' as const }] : []),
      { id: 'practice', label: 'Practice · 15 min · free', icon: 'bat', disabled: tooTired(state) },
    ] }, id => this.choose(id, tier), { cancel: 'Not now' });
  }

  /** Somebody who has never held the bat is not asked about opponents, house rules and tea. */
  private newcomer(): void {
    const tired = tooTired(this.world.state);
    this.world.menu({ title: '“You came! We are one short. Stand there, and hit it when it bounces. They bowl slowly to people they do not know.”', options: [
      { id: 'chase', label: `Play one over · 12 min${tired ? ' · too tired' : ''}`, icon: 'bat', disabled: tired },
      { id: 'practice', label: 'Only hit a few balls · 15 min · free', icon: 'bat', disabled: tired },
    ] }, id => id === 'chase' ? this.start({ mode: 'chase', tier: 0, bet: false, rules: [] }) : this.practise(), { cancel: 'Not now' });
  }

  private offer(mode: Mode, tier: number, label: string, icon: 'bat'): MenuOption {
    const { state } = this.world;
    return { id: mode, label: tooTired(state) ? `${label} · too tired` : `${label} · ${reward(prizeFor(state, { mode, tier }))}`, icon, disabled: tooTired(state) };
  }

  private choose(id: string, tier: number): void {
    if (id === 'again') this.rematch();
    else if (id === 'practice') this.practise();
    else if (id === 'chase') this.start({ mode: 'chase', tier, bet: false, rules: propose([], 1, Math.random) });
    else this.vote(tier);
  }

  private rematch(): void {
    const { state } = this.world;
    const beaten = SIDES.slice(0, records(state).cricketTier);
    const options = beaten.map(({ id, name }, tier) => ({ id, label: `${name} · ${reward(prizeFor(state, { mode: 'match', tier }))}`, icon: 'bat' as const }));
    this.world.menu({ title: '“Who wants another go at us?”', options: options.reverse() }, id => this.vote(SIDES.findIndex(side => side.id === id)), { cancel: 'Back', onCancel: () => this.meet() });
  }

  /** One rule is his, one is theirs, and one comes from the balconies. */
  private vote(tier: number): void {
    const { captain, wants } = sideAt(tier);
    const options = propose([], 3, Math.random).map((id): MenuOption => ({ id, label: `${RULES[id].name} · ${RULES[id].text}` }));
    this.world.menu({ title: `“Pick a rule. ${captain} picks one, and the balconies shout the third.”`, options },
      id => this.bet({ mode: 'match', tier, bet: false, rules: settle(id as RuleId, wants, Math.random) }), { cancel: 'Back', onCancel: () => this.meet() });
  }

  private bet(fixture: Fixture): void {
    if (!canBet(this.world.state)) return this.start(fixture);
    this.world.menu({ title: `“${sideAt(fixture.tier).captain} says the losers buy the chai.”`, options: [
      { id: 'yes', label: `Chai on it · win or lose ${rupees(CHAI)}`, icon: 'tea' },
      { id: 'no', label: 'Just the match' },
    ] }, id => this.start({ ...fixture, bet: id === 'yes' }), { cancel: null });
  }

  /** The bat is always there. So, usually, is somebody to bowl at him. */
  practise(): void {
    const no = stopped(this.world.state);
    if (no) return this.world.speak(no, 3200);
    if (tooTired(this.world.state)) return this.world.speak('My arms say no. My legs agree with my arms.', 3000);
    this.start({ mode: 'practice', tier: ladder(this.world.state), bet: false, rules: [] });
  }

  // --- After it ---

  start(fixture: Fixture, after?: After): void {
    const { world } = this;
    const stake = stakeOf(world.state, fixture);
    if (stake) world.apply(state => moveStake(state, -stake));
    world.play('cricket', { ...optionsFor(world.state, fixture) }, (result) => {
      let report!: Report;
      world.apply((state) => {
        report = settleGame(moveStake(state, stake), fixture, result);
        return report.state;
      });
      this.money(report);
      if (after) after(report, result);
      else this.tell(fixture, report, result);
    });
  }

  private money({ cash, glass }: Report): void {
    if (cash) {
      this.world.audio.play('cash');
      this.world.float(`${cash > 0 ? '+' : '−'}${rupees(Math.abs(cash))}`, cash > 0 ? 'good' : 'bad', { x: this.world.player.x + 26, y: this.world.player.y + 18 });
    }
    if (glass) this.world.toast('Mrs Khanna’s window', { text: `${rupees(glass)} for new glass. She has the number of the glass man by heart.`, tone: 'bad', icon: 'bat' });
  }

  private tell({ mode, tier }: Fixture, { played, promoted, best }: Report, { finished, won, score }: MinigameResult): void {
    const { world } = this;
    if (mode === 'practice' && !played) return;
    if (mode === 'practice') return world.speak(score ? `${score} in a row without getting out. ${pick(ALONE)}` : pick(ALONE), 3600);
    if (!finished) return world.speak(pick(LEFT), 3200);
    if (promoted && tier === TOP) return this.champions();
    if (promoted) this.climbed(tier);
    else world.speak(pick(AFTER[won ? 'won' : 'lost']), 3600);
    if (best) world.toast(`${score} runs, your best`, { text: 'Rohit has rubbed out the old number on the slate and written this one larger.', tone: 'gold', icon: 'bat' });
  }

  private climbed(tier: number): void {
    const { audio } = this.world;
    const next = sideAt(tier + 1);
    audio.cue('level-up', { volume: 0.12 });
    this.world.toast(`You beat ${sideAt(tier).name}`, { text: `Next: ${next.name}. ${next.scout}`, tone: 'gold', icon: 'trophy' });
    this.world.speak(PROMOTED[tier], 4400);
  }

  private champions(): void {
    this.world.audio.cue('applause', { volume: 0.18 });
    this.world.hud({ type: 'card', card: CARD });
  }
}
