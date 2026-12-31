import { claim, type Claim } from '../life/dailies.ts';
import { mayTurn, pin, turnPage } from '../life/chapters.ts';
import { rupees } from '../format.ts';
import { onMission } from '../life/missions.ts';
import { patchQuests, questsOf } from '../life/quests.ts';
import { quiet } from '../life/quests/arrivals.ts';
import { learn, stepNow } from '../life/quests/firstDays.ts';
import { dayCard, isNewDay, wake } from '../life/quests/morning.ts';
import { firstPage, readAgain, turning } from '../life/quests/pages.ts';
import { message } from '../life/social.ts';
import { track } from '../life/stats.ts';
import type { SimState } from '../types.ts';
import { othersBusy } from './missions/busy.ts';
import { NoticeBoard } from './quests/board.ts';
import { Burst } from './quests/burst.ts';
import { Ledger, mishaps, wages } from './quests/ledger.ts';
import { momentOf, objective } from './quests/objective.ts';
import type { System, World } from './world.ts';

/** Seconds between two looks at what has changed. */
const EVERY = 0.5;
const LINE = 'quests:goal';
/** Among the things he has learnt: that he keeps a diary. */
const DIARY = 'diary';

/** His contract starts on the second day. Whoever only looked in on the first owes the office nothing for leaving again. */
const docked = (before: SimState, now: SimState): boolean =>
  quiet(before) && quiet(now) && now.incident?.stage !== 'jail' && now.pendingDeductionInr > before.pendingDeductionInr;

/** The story, the notice board, medals, and the first days in the city. */
export function createQuests(world: World): System {
  let burst: Burst | undefined;
  const ledger = new Ledger(world, () => burst?.throw());
  // An earlier system may let time pass while this one is still being built.
  let board: NoticeBoard | undefined;
  let wait = EVERY;
  let seen: SimState | null = null;
  /** What the list of objectives says now. */
  let shown = '';

  /** Nobody is waiting for him, nothing is moving, and he has read everything else. */
  const calm = (): boolean => world.free && world.speed < 5 && !world.state.life.gig.bag.length && !onMission(world.state) && !world.state.speech && !ledger.busy && !othersBusy(world, 'quests');

  function morning(): void {
    if (!world.free) return;
    if (!questsOf(world.state).morning) return world.apply(wake);
    if (!isNewDay(world.state)) return;
    const card = dayCard(world.state);
    world.apply(wake);
    world.hud({ type: 'morning', card });
  }

  /** On the first day nothing stands between him and the street. His diary begins on the second, once he is outside. */
  function begin(): void {
    world.apply(state => patchQuests(state, { learnt: [...questsOf(state).learnt, DIARY] }));
    world.audio.cue('quest');
    world.hud({ type: 'page', leaves: [firstPage()] });
  }
  const beginning = (): boolean => {
    const { chapter, learnt } = questsOf(world.state);
    return chapter === 0 && !learnt.includes(DIARY) && !quiet(world.state) && ['lane', 'city'].includes(momentOf(world).where);
  };

  function endChapter(): void {
    const ended = questsOf(world.state).chapter;
    world.apply(turnPage);
    world.audio.cue('applause');
    world.hud({ type: 'page', leaves: turning(world.state, ended) });
  }

  /** The first step that somebody asks him for is announced by them, once. */
  function invite(): void {
    const step = stepNow(momentOf(world));
    const { from, text, id } = step ?? {};
    if (!from || !text || questsOf(world.state).learnt.includes(`${id}?`)) return;
    world.apply(state => patchQuests(message(state, from, text), { learnt: [...questsOf(state).learnt, `${id}?`] }));
    world.toast(`${from} has written`, { text, icon: 'mail' });
    world.audio.cue('message');
  }

  function follow(): void {
    const item = objective(world);
    const now = JSON.stringify(item);
    if (now === shown) return;
    shown = now;
    world.track(LINE, item);
  }

  function look(): void {
    seen = world.state;
    const next = learn(momentOf(world));
    if (next !== world.state) world.apply(() => next);
    ledger.check();
    morning();
    follow();
    board?.refresh();
    if (!calm()) return;
    if (beginning()) return begin();
    if (mayTurn(world.state)) return endChapter();
    invite();
    if (!quiet(world.state) || !stepNow(momentOf(world))) ledger.introduce();
  }

  function paid({ state, title, gets, bonus }: Claim): void {
    world.apply(() => state);
    world.audio.cue('coin');
    world.toast(title, { text: bonus ? `${gets}. ${questsOf(state).taskStreak} days in a row, so ${rupees(bonus)} more` : gets, tone: 'gold', icon: 'q-board' });
  }

  const COMMANDS: Record<string, (arg: string) => void> = {
    'quests:claim': id => {
      const done = claim(world.state, id);
      if (done) paid(done);
    },
    'quests:pin': id => world.apply(state => pin(state, id)),
    'quests:seen': id => world.apply(state => patchQuests(state, { fresh: id ? questsOf(state).fresh.filter(one => one !== id) : [] })),
    'quests:alone': () => world.apply(state => patchQuests(state, { alone: true })),
    'quests:read': index => world.hud({ type: 'page', leaves: readAgain(world.state, Number(index)) }),
  };

  return {
    create() {
      board = new NoticeBoard(world);
      burst = new Burst(world);
      seen = null;
      shown = '';
    },
    update(dt) {
      ledger.update(dt);
      wait -= dt;
      if (wait > 0 || world.state === seen) return;
      wait = EVERY;
      // What he was told before he lay down is not true any more when he wakes up.
      if (world.state.phase === 'alarm' || world.state.phase === 'sleeping') return follow();
      look();
    },
    time(before) {
      const paid = wages(before, world.state);
      if (paid) world.apply(state => track(state, 'earned', paid));
      const now = mishaps(before, world.state);
      if (now.length) world.apply(state => now.reduce((next, id) => track(next, id), state));
      if (docked(before, world.state)) world.apply(state => ({ ...state, pendingDeductionInr: before.pendingDeductionInr, outsideMinutes: before.outsideMinutes }));
    },
    light: day => board?.light(day),
    command(action, arg = '') {
      if (!Object.hasOwn(COMMANDS, action)) return false;
      COMMANDS[action](arg);
      return true;
    },
  };
}
