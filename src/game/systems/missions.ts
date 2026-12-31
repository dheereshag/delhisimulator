import { registerAtlas } from '../art/landmarks/atlas.ts';
import { MISSION_PEOPLE, missionPeople, MISSION_PROPS, missionProps } from '../art/missions.ts';
import { rupees } from '../format.ts';
import { ARCS, arcOf, CALLERS, choiceIn, endingOf, isMission, offerMission, onMission, planOf, putDown, take, thereFrom, type MissionId, type Result } from '../life/missions.ts';
import { Hands } from './gali/hands.ts';
import { declare, othersBusy } from './missions/busy.ts';
import { Marks } from './missions/marks.ts';
import { Phone } from './missions/phone.ts';
import { inPicture } from '../view.ts';
import { away, Run } from './missions/run.ts';
import { SCRIPTS } from './missions/scenes.ts';
import type { System, World } from './world.ts';

/** Close enough to its place for a mission to be the thing he is doing: before it has begun, and once he is in it. */
const NEAR = { before: 340, during: 800 } as const;
/** So far from its stage nobody sees it being taken down for the night. */
const OUT_OF_SIGHT = 420;
const clock = (hour: number): string => `${Math.floor(hour) % 12 || 12}${hour % 1 ? `:${Math.round(hour % 1 * 60)}` : ''} ${hour < 12 ? 'AM' : 'PM'}`;
const WORD: Record<Result, string> = { clean: 'Clean', crooked: 'Crooked, but done', cooked: 'Not today' };

/** The people who ring, and whatever they have talked him into. */
export function createMissions(world: World): System {
  let hands: Hands;
  let marks: Marks;
  let phone: Phone;
  let run: Run | null = null;
  /** The one whose people have gone home for today. */
  let resting: MissionId | null = null;

  const engaged = (): boolean => phone.busy || (!!run && (run.talking || hands.busy || (!!run.target && away(run.target, world.player) < NEAR[run.index ? 'during' : 'before'])));

  function clear(): void {
    run?.destroy();
    run = null;
  }

  /** Sets the stage for whatever he is in the middle of, once its people are there. */
  function attend(): void {
    const id = onMission(world.state);
    if (run || !id) return;
    const from = thereFrom(world.state, id);
    if (from === null) {
      resting = null;
      run = new Run(world, hands, id, over);
    } else if (resting !== id) {
      resting = id;
      const { title, caller, where } = planOf(id);
      world.track('mission', { title, detail: `${where}, from ${clock(from)}. ${CALLERS[caller].name} says there is no hurry`, icon: SCRIPTS[id].icon, tone: 'info', order: 12 });
    }
  }

  function begin(): void {
    clear();
    phone.stop();
    resting = null;
    attend();
  }

  /** People go home at night. They come back to exactly where he and they have left it. */
  function retire(): void {
    if (!run || run.talking || hands.busy || onMission(world.state) !== run.id || thereFrom(world.state, run.id) === null) return;
    if (run.target && (away(run.target, world.player) < OUT_OF_SIGHT || inPicture(world.scene.cameras.main.worldView, run.target, 160))) return;
    clear();
  }

  /** How it went, on one card, and what will still be there next week. */
  function over(ended: Run, result: Result, pay: number): void {
    // The scene stays as it is until he has read it.
    world.scene.time.delayedCall(result === 'cooked' ? 1200 : 700, () => {
      if (run === ended) clear();
      tell(ended, result, pay);
    });
    world.track('mission', null);
  }

  function tell({ id, script: { icon } }: Run, result: Result, pay: number): void {
    const { title, leaves, caller } = planOf(id);
    const { name } = CALLERS[caller];
    world.audio.cue(result === 'cooked' ? 'groan' : 'applause', { volume: 0.12 });
    if (result === 'cooked') return world.toast(`${title}: not today`, { text: `${rupees(pay)} for petrol. ${name} will try again tomorrow, and has written your name down.`, tone: 'bad', icon: 'calls' });
    world.hud({ type: 'card', card: {
      kicker: WORD[result], title, tone: result === 'clean' ? 'gold' : 'info', icon, button: 'Go on',
      lines: [`${pay ? `${rupees(pay)} from ${name}.` : `No money. ${name} will not forget it.`}`, `Left behind: ${leaves[0].toLowerCase()}${leaves.slice(1)}.`],
    } });
    const arc = arcOf(id);
    const ending = arc && endingOf(world.state, arc);
    if (arc && ending) world.toast(ARCS[arc].endings[ending].title, { text: `“${ARCS[arc].title}” has come to its end. It is in Calls.`, tone: 'gold', icon: 'respect' });
  }

  const COMMANDS: Record<string, (id: MissionId) => void> = {
    'missions:take': id => {
      if (choiceIn(world.state, id) || onMission(world.state) === id) return;
      world.apply(state => take(state, id));
      begin();
      world.toast(planOf(id).title, { text: planOf(id).where, icon: 'calls' });
    },
    'missions:offer': id => world.apply(state => offerMission(state, id)),
    'missions:call': id => { if (!run && !choiceIn(world.state, id)) phone.call(id); },
  };

  function drop(): void {
    if (run?.talking || hands.busy) return;
    clear();
    world.apply(putDown);
    world.track('mission', null);
    resting = null;
    world.toast('Put down', { text: 'It stays in Calls, exactly as you left it.', icon: 'calls' });
  }

  return {
    create() {
      registerAtlas(world.scene, MISSION_PEOPLE, missionPeople, 1024);
      registerAtlas(world.scene, MISSION_PROPS, missionProps, 1024);
      hands = new Hands(world);
      marks = new Marks(world);
      phone = new Phone(world, () => !run && !onMission(world.state) && !othersBusy(world, 'mission'), begin);
      declare(world, 'mission', engaged);
      [run, resting] = [null, null];
      attend();
    },
    update(dt) {
      hands.update(dt);
      attend();
      run?.update(dt);
      marks.update(dt);
      phone.update(dt);
    },
    time: retire,
    light() {
      run?.relight();
      marks?.relight();
    },
    command(action, arg = '') {
      if (action === 'missions:drop') {
        drop();
        return true;
      }
      if (!Object.hasOwn(COMMANDS, action) || !isMission(arg)) return false;
      COMMANDS[action](arg);
      return true;
    },
    destroy() {
      clear();
      phone.destroy();
      marks.destroy();
    },
  };
}
