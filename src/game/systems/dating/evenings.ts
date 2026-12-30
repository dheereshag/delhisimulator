import type { Occasion } from '../../art/dating/wardrobe.ts';
import { weddingPhoto } from '../../art/dating/photograph.ts';
import { figureOf } from '../../life/body.ts';
import { minutesLate, planName } from '../../life/dating/diary.ts';
import { alone, chat, meeting, type SoloId } from '../../life/dating/evening.ts';
import { atHome, settleHome, type PastimeId } from '../../life/dating/home.ts';
import { scriptFor } from '../../life/dating/occasions.ts';
import { womanOf } from '../../life/dating/people.ts';
import type { Script } from '../../life/dating/script.ts';
import { hear, settle, settleAlone, type Outcome } from '../../life/dating/settle.ts';
import { datingOf, patchDating, stageOf, type Plan, type WomanId } from '../../life/dating/state.ts';
import { chatted, metHer, walkedOut } from '../../life/dating/street.ts';
import { ceremony, groomIn, rescued, SIZES, wed } from '../../life/dating/wedding.ts';
import type { DateOptions } from '../../minigames/date.ts';
import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';

/** Evenings that call for something better than a T-shirt. */
const DRESSED: readonly string[] = ['party', 'parents', 'families', 'propose'];

interface Result { finished: boolean; outcome: Outcome }

function play(world: World, script: Script, who: WomanId | null, occasion: Occasion, done: (result: Result) => void, part = 0): void {
  world.dismount();
  const options: DateOptions = { script, who, occasion, part };
  world.play('date', { ...options }, ({ finished, extra = {} }) => done({ finished, outcome: extra }));
}

/** The street goes dark and light again. Until then nobody can start the same evening a second time. */
export function goHome(world: World, change: (state: SimState) => SimState, then: () => void = () => {}): void {
  world.occupy(true);
  world.pass(change, () => {
    world.occupy(false);
    then();
  });
}

export function meetHer(world: World, id: WomanId): void {
  const script = meeting(id);
  play(world, script, id, 'work', ({ finished, outcome }) => {
    if (!finished) return;
    world.apply(state => metHer(state, id, script, outcome));
    world.toast(womanOf(id).name, { text: 'Her number is in Two Cups now. Your friends would like it to be known that they saw everything.', tone: 'gold', icon: 'dt-cups' });
  });
}

export function chatWith(world: World, id: WomanId): void {
  const script = chat(world.state, id);
  play(world, script, id, 'work', ({ finished, outcome }) => world.apply(state => chatted(state, id, script, outcome, finished)));
}

/** What has become of them, when that is something to put on a card. */
const TURNS: Partial<Record<ReturnType<typeof stageOf>, (name: string) => [title: string, line: string]>> = {
  seeing: name => ['The first evening', `You and ${name} have been out. Nobody has fallen into anything.`],
  together: name => ['Together', `You and ${name}. It was said out loud, by both of you, on the same evening.`],
  home: name => ['One key, two people', `${name} lives with you now. There are twelve boxes in the corridor. Nine of them say “misc”.`],
  engaged: name => ['She said yes', `${name} and you. The rest is in Two Cups, under Wedding: a size, a day, and somebody for each job.`],
  past: name => ['That was that', `You and ${name} have said it properly. It is quiet now. You may call somebody. You may also eat something first.`],
};

/** Long enough for the street to be back before anything is written across it. */
const AFTER = 900;

function announce(world: World, id: WomanId, before: SimState): void {
  const stage = stageOf(world.state, id);
  const turn = stage === stageOf(before, id) ? undefined : TURNS[stage]?.(womanOf(id).name);
  if (!turn) return;
  const [title, words] = turn;
  world.hud({ type: 'card', card: { title, lines: [words], icon: stage === 'engaged' ? 'dt-ring' : 'dt-cups', tone: stage === 'past' ? 'info' : 'gold' } });
  if (stage !== 'past') world.audio.cue('level-up');
}

/** An evening that was arranged, from her “there you are” to the way home. */
export function goOut(world: World, plan: Plan): void {
  const late = Math.max(0, minutesLate(world.state, plan));
  const { who, kind } = plan;
  const script = scriptFor(world.state, plan, late);
  const before = world.state;
  play(world, script, who, DRESSED.includes(kind) ? 'fancy' : 'out', ({ finished, outcome }) => {
    goHome(world, state => finished ? settle(patchDating(state, { plan: null }), plan, script, outcome, late) : walkedOut(hear(state, who, script, outcome), who), () => world.scene.time.delayedCall(AFTER, () => announce(world, who, before)));
  });
}

export function goAlone(world: World, kind: SoloId): void {
  play(world, alone(world.state, kind), null, 'out', ({ finished }) => {
    if (finished) goHome(world, state => settleAlone(state, kind), () => world.toast(planName(kind), { text: 'On your own, and in good company.', icon: 'dt-cups' }));
  });
}

export function stayIn(world: World, id: WomanId, pastime: PastimeId): void {
  play(world, atHome(world.state, id, pastime), id, 'out', ({ finished, outcome }) => {
    if (finished) goHome(world, state => settleHome(state, id, pastime, outcome));
  });
}

// --- The wedding ---

const RESCUE = 0.45;

function celebrate(world: World, id: WomanId, quality: number, size: keyof typeof SIZES, story: string): void {
  const { set } = SIZES[size];
  const { state } = world;
  world.audio.cue('applause');
  world.hud({ type: 'card', card: {
    title: `${womanOf(id).name} and you`, tone: 'gold', button: 'Go home, both of you', picture: { name: `wedding-${id}-${size}`, draw: () => weddingPhoto(id, { ...figureOf(state), outfit: groomIn(state) }, set, state.day) },
    lines: [story, quality >= RESCUE ? 'Everybody says it was the best one this year. They have said it to all of them. This time they mean it.' : 'It went wrong in four places. It is already the best story that anybody in the lane has got.'],
  } });
}

/**
 * The wedding they have planned, whatever day it is, from wherever it was interrupted. False when there is nobody to
 * marry, or the cards are not out. Stories may call it; on the day itself it is what E does at the door.
 */
export function startCeremony(world: World): boolean {
  const script = ceremony(world.state);
  const { wedding } = datingOf(world.state);
  if (!script || !wedding?.paid) return false;
  const { who, size, part, score } = wedding;
  play(world, script, who, 'bride', ({ finished, outcome }) => {
    const { act, part: reached = part } = outcome;
    // Whoever left before anything was played has not changed what came before.
    const quality = act === undefined ? score || 0.6 : score ? (score + act) / 2 : act;
    if (!finished) return world.apply(state => patchDating(state, { wedding: { ...wedding, part: reached, score: quality } }));
    goHome(world, state => wed(hear(state, who, script, outcome), quality), () => world.scene.time.delayedCall(AFTER, () => celebrate(world, who, quality, size, rescued(wedding, quality))));
  }, part);
  return true;
}

