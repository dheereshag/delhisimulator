import { joins } from '../../../life/missions/verbs.ts';
import type { Look } from '../../encounters/actor.ts';
import type { Point } from '../../world.ts';
import { hop, village } from '../kit.ts';
import type { Run, Script } from '../run.ts';

const SQUARE = village(890, 796);
const HOST = village(910, 780);
const ENOUGH = 5;

interface House { look: Look; name: string; at: Point; needs: number; hint: string; no: string; yes: string }
/** Each of them would ride it, if enough others did. The two at the end would, if the other one did not. */
const HOUSES = {
  widow: { look: 'sareeCardigan', name: 'Kamla', at: village(1010, 770), needs: 1, hint: 'Nobody has asked me yet', no: '', yes: 'Me? First? I have been waiting to go somewhere since the bridge was built. Write large.' },
  teacher: { look: 'm-professor', name: 'Master Harpal', at: village(1130, 690), needs: 2, hint: 'Will follow one, but not lead', no: 'It is an excellent plan. I will tell my pupils that I nearly signed it. Is anybody on it?', yes: 'Kamla has? Then it is a movement, and not an adventure. Here.' },
  grocer: { look: 'kurta', name: 'Lalit the grocer', at: village(740, 700), needs: 3, hint: 'Wants two customers on board', no: 'If I go to the city at night, my customers must also be there. Otherwise I am only a man on a bus.', yes: 'Kamla buys soap, the teacher buys chalk. That is a market. I am in.' },
  tailor: { look: 'salwar', name: 'The tailor', at: village(820, 740), needs: 4, hint: 'Wants to hear three names', no: 'Tell me three names. With one name it is gossip. With three it is fashion.', yes: 'Three! And the grocer among them, who says no to weather. Where do I sign?' },
  harnam: { look: 'sardarElder', name: 'Harnam', at: village(984, 804), needs: 99, hint: 'Will not sit in a bus with Sukhdev', no: 'Is Sukhdev going? Then I am not. He has my ladder. Since the year of the big hail.', yes: 'He held the other end. He remembered which end was mine.' },
  sukhdev: { look: 'uncleSweater', name: 'Sukhdev', at: village(1050, 840), needs: 99, hint: 'Will not sit in a bus with Harnam', no: 'With Harnam? In the dark? He says that I have his ladder. I have a ladder. Everybody has a ladder.', yes: 'I was going to give it back. It was never the right year.' },
  young: { look: 'student', name: 'A student', at: village(800, 800), needs: 7, hint: 'Will sign last, on principle', no: 'I need this bus more than anybody, so if I sign, they will say that it is for me. I sign last.', yes: 'All of them? Sukhdev as well? Give me that before somebody wakes up.' },
} satisfies Record<string, House>;
type HouseId = keyof typeof HOUSES;
const IDS = Object.keys(HOUSES) as HouseId[];

const signed = (run: Run): number => IDS.filter(id => run.recall(id)).length;

function sign(run: Run, id: HouseId): void {
  run.note(id, 1);
  hop(run, id);
  run.world.audio.cue('stamp', { volume: 0.12 });
  run.say(id, HOUSES[id].yes);
  run.world.float(`${signed(run)} of 7`, 'gold', run.people[id]);
}

function knock(run: Run, id: HouseId): void {
  const { needs, no } = HOUSES[id];
  if (joins({ needs }, signed(run))) sign(run, id);
  else {
    run.note('no', run.recall('no') + 1);
    run.say(id, no);
    run.world.audio.cue('groan', { volume: 0.05 });
  }
  progress(run);
}

function progress(run: Run): void {
  const count = signed(run);
  run.task(run.recall('ladder') ? 'The ladder is leaning at Sukhdev’s. Carry it to Harnam' : count === 4 ? 'Four names. The fifth one is difficult' : `${count} of 7 names, and ${ENOUGH} are needed`, count / 7);
  if (count === 4 && !run.recall('stuck')) {
    run.note('stuck', 1);
    run.after(3, () => run.say('host', 'Four! And now it is Harnam or Sukhdev, who have not spoken since the big hail. Come here a minute.'));
  }
}

function doors(run: Run): void {
  progress(run);
  for (const id of IDS) {
    const { name, hint } = HOUSES[id] as House;
    run.spot(id, () => run.recall(id) ? null : `Ask ${name} · ${hint}`, run.people[id], () => knock(run, id));
  }
  run.spot('fifth', () => signed(run) >= 4 && !run.recall('ladder') ? 'Talk about the fifth name' : null, HOST, () => fifth(run));
  if (run.recall('ladder')) ladder(run);
}

/** His first month is paid, so nobody has to ask about it again. */
function early(run: Run): void {
  run.talk([['young', 'You are paying for me to go first. All right. But I will tell everybody that I was sixth.']], () => end(run, 'without'));
}

function fifth(run: Run): void {
  if (run.recall('young')) return early(run);
  const { balanceInr } = run.world.state;
  run.ask('host', 'Four names, and two old fools with one ladder. What do we do?', [
    { id: 'mended', label: 'Carry the ladder home, with both of them watching', run: () => {
      run.note('ladder', 1);
      progress(run);
      ladder(run);
    } },
    { id: 'without', label: 'Pay the student’s first month, so that he signs early · ₹250', disabled: balanceInr < 250, run: () => run.spend(3, () => {
      sign(run, 'young');
      early(run);
    }, { cash: -250 }) },
    { id: 'alone', label: 'Write down your own family, who left', run: () => run.talk([
      ['me', 'We had a house here once, with a blue door. I write the name. It takes longer than a name should.'],
      ['host', 'That household has not lived here for six years. And yet I can read it perfectly.'],
    ], () => end(run, 'alone')) },
  ], 'Ask round once more');
}

/** It was at Sukhdev's all the time, and everybody knew. */
function ladder(run: Run): void {
  const from = HOUSES.sukhdev.at;
  const to = HOUSES.harnam.at;
  run.put('ladder', 'ladder', { x: from.x + 18, y: from.y });
  run.say('sukhdev', 'That one? That is only standing there. For six years. Take the front, it is heavier than it was.');
  run.spot('ladder', 'Take the front of the ladder', { x: from.x + 14, y: from.y + 6 }, () => {
    run.remove('ladder');
    const { player } = run.world;
    const image = run.put('carry', 'ladder', player);
    run.people.sukhdev.follow(player, 24);
    run.work({
      work: { verb: 'turns', count: 14 }, from: { x: from.x, y: from.y + 10 }, to: { x: to.x + 16, y: to.y + 8 },
      along: () => image.setPosition(player.x + 8, player.y - 4).setDepth(player.depth + 0.2).setAngle(84),
      done: () => peace(run),
    });
    // Whoever walks off has left it where he stood.
    run.every(() => {
      if (run.hands.busy) return false;
      image.setAngle(0);
      return true;
    });
  });
}

function peace(run: Run): void {
  run.people.sukhdev.stay();
  run.talk([
    ['harnam', 'It has a new rung.'],
    ['sukhdev', 'The third one broke. In the first year. I put in a better one.'],
    ['harnam', 'You mended my ladder.'],
    ['sukhdev', 'I was going to say so. And then it was the next year.'],
  ], () => {
    for (const id of ['harnam', 'sukhdev', 'young'] as const) sign(run, id);
    end(run, 'mended');
  });
}

function end(run: Run, choice: string): void {
  run.enter('host', 'm-dharampal', HOST, 'Dharampal');
  for (const id of IDS) if (run.recall(id)) run.people[id].stay('clap');
  run.talk([['host', choice === 'mended' ? 'Seven of seven. The company asked for five. I will frame the other two.' : 'Five of seven. It comes on Monday. Now, lunch. Sit. That was not a question.']],
    () => run.finish(run.recall('no') > 7 ? 'crooked' : 'clean', choice));
}

export const bus: Script = {
  icon: 'mission-bus',
  dress: run => {
    run.absent('dharampal', 'kamla', 'harpal', 'lalit');
    run.enter('host', 'm-dharampal', HOST, 'Dharampal');
    for (const id of IDS) run.enter(id, HOUSES[id].look, HOUSES[id].at, HOUSES[id].name);
  },
  beats: [
    { goal: 'Meet Dharampal in the square of Yellowfield', detail: 'The highway east, then the lane down', at: SQUARE, begin: run => run.spot('host', 'Talk to Dharampal', HOST, () => run.talk([
      ['host', 'Everybody will ride it if somebody else does. I have asked them all together. They looked at their shoes, seven pairs.'],
      ['host', 'So ask them one by one, and begin with whoever nobody has asked.'],
    ], () => run.next())) },
    { goal: 'Five of seven households', at: SQUARE, begin: doors },
  ],
};
