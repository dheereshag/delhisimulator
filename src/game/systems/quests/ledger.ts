import type { Cue } from '../../audio.ts';
import type { HudEvent } from '../../bridge.ts';
import { award, type Achievement } from '../../life/achievements.ts';
import { chapterOf, progress } from '../../life/chapters.ts';
import { finish, refresh, rewardOf, sendOn, worthOf, type BigTask, type Claim, type Task } from '../../life/dailies.ts';
import { arrive, bringer, nextArrival, noticeUsed } from '../../life/quests/arrivals.ts';
import { questsOf } from '../../life/quests.ts';
import { grant } from '../../life/quests/ending.ts';
import type { Goal } from '../../life/quests/goal.ts';
import { levelUps, SKILL_ICONS, worthOf as skillWorth } from '../../life/quests/skills.ts';
import { level, SKILLS, type SkillId } from '../../life/skills.ts';
import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';

type Toast = Omit<Extract<HudEvent, { type: 'toast' }>, 'type'>;
interface News extends Toast {
  cue: Cue;
  float?: string;
  /** Worth throwing gold paper for. */
  big?: boolean;
  /** The paper this is about. Once that is paid for, it is no news any more. */
  paper?: string;
}

/** Seconds between two pieces of news, so that each can be read. */
const APART = 2.6;
/** More medals than this at once are told together: he had earned them before anybody was counting. */
const MANY = 3;

/** Compares what he has done with what was asked for, writes it down, and tells him one thing after another. */
export class Ledger {
  private readonly world: World;
  private readonly news: News[] = [];
  private readonly celebrate: () => void;
  private rest = 0;

  constructor(world: World, celebrate: () => void) {
    this.world = world;
    this.celebrate = celebrate;
  }

  /** Something may have changed. Asks every rule, and saves only when one of them has an answer. */
  check(): void {
    const { state } = this.world;
    const sent = sendOn(noticeUsed(state));
    const papers = finish(refresh(sent.state));
    const goals = progress(papers.state);
    const levels = levelUps(goals.state);
    const medals = award(levels.state);
    const wishes = grant(medals.state);
    if (wishes.state === state) return;
    this.world.apply(() => wishes.state);
    if (sent.now.length) this.sentOn(sent.now);
    for (const paper of papers.now) this.finished(paper);
    if (goals.now.length) this.goals(goals.now);
    for (const id of levels.now) this.levelUp(id);
    this.medals(medals.now);
    for (const { text } of wishes.now) this.tell({ title: text, text: 'A wish has come true. There is an envelope, too', icon: 'q-star', tone: 'gold', cue: 'applause' });
  }

  private sentOn(now: readonly Claim[]): void {
    this.tell({ title: 'Sent on from the notice board', text: now.map(({ gets }) => gets).join('. '), icon: 'q-board', tone: 'gold', cue: 'coin' });
  }

  private finished(paper: Task | BigTask): void {
    const gets = 'prize' in paper ? worthOf(paper) : rewardOf(paper);
    this.tell({ title: `Done: ${paper.text}`, text: `${gets}. Collect it at the notice board, or under Goals`, icon: paper.icon, tone: 'good', cue: 'quest', float: 'Done', paper: paper.id });
  }

  private goals(now: readonly Goal[]): void {
    const { title, needs } = chapterOf(this.world.state)!;
    const done = questsOf(this.world.state).done.length;
    const text = done < needs ? `${done} of ${needs} for “${title}”` : `Enough for “${title}”. The page turns when things are quiet`;
    this.tell({ title: now.length > 1 ? `${now.length} goals reached` : now[0].text, text, icon: now[0].icon, tone: 'good', cue: 'quest' });
  }

  private levelUp(id: SkillId): void {
    const now = level(this.world.state, id);
    this.tell({ title: `${SKILLS[id].label}, level ${now}`, text: skillWorth(id, now), icon: SKILL_ICONS[id], tone: 'gold', cue: 'level-up', float: 'Level up', big: true });
  }

  private medals(now: readonly Achievement[]): void {
    if (now.length > MANY) return this.tell({ title: `${now.length} medals you had earned already`, text: 'They are under Goals. Somebody has polished them', icon: 'q-medal', tone: 'gold', cue: 'quest' });
    for (const { name, how, icon } of now) this.tell({ title: name, text: how, icon, tone: 'gold', cue: 'quest', float: 'Medal', big: true });
  }

  /** Somebody puts another part of the city on his phone. */
  introduce(): void {
    const id = nextArrival(this.world.state);
    if (!id) return;
    this.world.apply(state => arrive(state, id));
    this.tell({ title: `${bringer(id)} has written`, text: this.world.state.life.social.messages[0].text, icon: 'mail', tone: 'info', cue: 'message' });
  }

  private tell(news: News): void {
    this.news.push(news);
  }

  get busy(): boolean {
    return this.news.length > 0 || this.rest > 0;
  }

  private old({ paper }: News): boolean {
    const { daily, weekly } = questsOf(this.world.state);
    return !!paper && [...daily.claimed, ...weekly.claimed].includes(paper);
  }

  update(dt: number): void {
    this.rest = Math.max(0, this.rest - dt);
    if (this.rest || !this.world.free) return;
    const next = this.news.shift();
    if (!next || this.old(next)) return;
    const { title, text, tone, icon, cue, float, big } = next;
    this.rest = APART;
    this.world.toast(title, { text, tone, icon });
    this.world.audio.cue(cue);
    if (float) this.world.float(float, 'gold');
    if (big) this.celebrate();
  }
}

/** Salaries reach the bank without passing through his hands, so they are counted here. */
export function wages(before: SimState, now: SimState): number {
  const paydays = Math.floor(now.day / 7) - Math.floor(before.day / 7);
  return now.salarySlips.slice(0, paydays).reduce((sum, pay) => sum + pay, 0);
}

/** Things that only the clock knows have happened. */
export function mishaps(before: SimState, now: SimState): Array<'collapses' | 'jailDays'> {
  const jailed = now.incident?.stage === 'jail' && now.incident.days > (before.incident?.days ?? 0);
  return [...before.health <= 0 && now.health > 0 ? ['collapses' as const] : [], ...jailed ? ['jailDays' as const] : []];
}
