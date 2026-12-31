import type { SimState } from '../../types.ts';
import { dressedUp } from '../enclave/wardrobe.ts';
import { beats, evening, upset } from './evening.ts';
import type { KindId } from './kinds.ts';
import { womanOf } from './people.ts';
import { ask, line, lines, type Beat, type Script } from './script.ts';
import { FAMILIES, isSpecial, MUM, ringsFor, saysYes, SPECIALS, unsaid, type SpecialId } from './specials.ts';
import { bondOf, type Plan, type WomanId } from './state.ts';
import type { Woman } from './types.ts';

const ENDING = (woman: Woman): Beat[] => [
  { quiet: 3, text: `${woman.name} looks at you, and she already half knows.` },
  ask('end', '(calm) You have got something on your mind. Say it.', [
    ['“I do not think that I am the right one for you. I am sorry”', woman.says.ended, { trust: 6 }, 'end'],
    ['“I would rather be on my own for a while”', woman.says.ended, { trust: 6 }, 'end'],
    ['“I was going to say something stupid. I would like to stay”', '(calm) ...All right. But next time you go quiet for a week, tell me what it is about.', { trust: 2, comfort: -4 }],
  ]),
];

function proposal(state: SimState, woman: Woman): Beat[] {
  const yes = saysYes(state, woman.id);
  const missing = unsaid(state, woman);
  return [
    line(`* You have brought her here: ${woman.marry.place}. Your mouth is quite dry.`),
    ask('ring', '* What are you holding in your hand?', ringsFor(state, woman.id)),
    ask('words', '(surprised) ...What are you doing down there? Have you lost something?', [
      ['“Will you marry me?”', woman.marry[yes ? 'yes' : 'notYet'], {}, yes ? 'engaged' : 'notyet'],
      ['“I would like to go on asking you how your day was. For good”', woman.marry[yes ? 'yes' : 'notYet'], {}, yes ? 'engaged' : 'notyet'],
      ['“Only my shoelace”', '(laugh) You are wearing sandals.', { comfort: 2 }],
    ]),
    ...(yes ? [] : lines(missing.map(reason => `* ${reason}.`))),
  ];
}

function movingIn(state: SimState, woman: Woman): Beat[] {
  const { interest, comfort, trust } = bondOf(state, woman.id);
  const ready = interest >= 58 && comfort >= 60 && trust >= 58;
  return [
    ask('key', '* The key lies on the table between you. It is only a key. It weighs about eleven kilos.', [
      ['“Would you like to live here?”', ready ? ['(warm) Yes. ...Yes, I would.', woman.movingIn] : ['(warm) I like it that you ask. Not yet. I still like ringing the bell here.'], ready ? { comfort: 6 } : { trust: 3 }, ready ? 'home' : 'notyet'],
      ['“I would like that. I am also afraid of it”', ready ? ['(warm) So am I. Then we can put both of those in the wardrobe as well.', woman.movingIn] : ['(warm) Then let us be afraid of it for a bit longer. I am in no hurry.'], ready ? { comfort: 6, trust: 4 } : { trust: 5 }, ready ? 'home' : 'notyet'],
      ['“It is for watering the plants”', '(laugh) You have not GOT any plants.', { interest: 2 }],
    ]),
  ];
}

function special(state: SimState, id: WomanId, kind: SpecialId): Beat[] {
  const woman = womanOf(id);
  switch (kind) {
    case 'sorry': return upset(woman, bondOf(state, id).quarrel ?? 'late');
    case 'end': return ENDING(woman);
    case 'friend': return beats(woman.friend.beats);
    case 'parents': return beats([...(dressedUp(state) ? ['* You have ironed your shirt. Somebody looks at the collar and nods.'] : []), ...woman.parents.beats]);
    case 'mum': return [...beats(MUM), line(`* The next morning there is a message from Mum. “${woman.mum}”`)];
    case 'movein': return movingIn(state, woman);
    case 'propose': return proposal(state, woman);
    case 'families': return beats(FAMILIES.before);
  }
}

/** What is behind them in the place that means something to her. */
const PROPOSED: Readonly<Record<WomanId, Script['place']>> = { anjali: 'station', samira: 'clinic', ishita: 'garden', noor: 'screen', priya: 'garden', kavya: 'street' };

/** Whatever he has arranged, written out from beginning to end. */
export function scriptFor(state: SimState, { who, kind }: Pick<Plan, 'who' | 'kind'>, late: number): Script {
  if (!isSpecial(kind)) return evening(state, who, kind as KindId, late);
  const { name, set, act, hint } = SPECIALS[kind as SpecialId] as { name: string; set: Script['place']; act: Extract<Script['parts'][number], { act: unknown }>['act'] | null; hint?: string };
  const talk = special(state, who, kind);
  const title = ['friend', 'parents', 'mum', 'families'].includes(kind) ? name : womanOf(who).name;
  return { title, place: kind === 'propose' ? PROPOSED[who] : set, parts: act ? [{ talk }, { act, hint }, { talk: beats(FAMILIES.after) }] : [{ talk }] };
}
