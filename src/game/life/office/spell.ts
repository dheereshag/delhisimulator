import { apply, offers, openingProblem, openings, agencyOffer, active } from '../../career.ts';
import type { CompanyId } from '../../companies.ts';
import type { SimState } from '../../types.ts';
import { applyEffects, type Effects } from '../effects.ts';
import { message } from '../social.ts';
import { roommates, nameOf, warmth } from './people.ts';
import { patchOffice, type Spell } from './state.ts';

/** The days between two jobs, as a story in parts. Each part waits for its day and its hour. */
interface Answer { label: string; says: string; effects?: Effects; does?: (state: SimState) => SimState }
interface Part { id: string; from: string; /** Days after the box. */ day: number; minute: number; text: (state: SimState) => string; answers: readonly Answer[]; when?: (spell: Spell) => boolean }

const tell = (told: Spell['told']) => (state: SimState): SimState => patchSpell(state, { told });
const lie = (state: SimState): SimState => patchSpell(state, { told: 'hidden', lies: (state.life.office.spell?.lies ?? 0) + 1 });

function patchSpell(state: SimState, change: Partial<Spell>): SimState {
  const { spell } = state.life.office;
  return spell ? patchOffice(state, { spell: { ...spell, ...change } }) : state;
}

/** Somebody he knows says his name in the right room. The next rung if he is ready for it. */
export function wordOfMouth(state: SimState): SimState {
  if (active(state).some(({ result }) => result === 'invite' || result === 'offer')) return state;
  const [best] = openings(state).filter((one) => !openingProblem(state, one)).sort((a, b) => b.rank - a.rank);
  return best ? apply(state, best, 'referral', 0) : state;
}

/** The former colleague most likely to pick up the phone. */
export function oldFriend(state: SimState): string {
  const [last = 'base'] = state.career.past as CompanyId[];
  return [...roommates(last)].sort((a, b) => warmth(state, b) - warmth(state, a))[0];
}

const claimBack = (share: number) => (state: SimState): SimState => {
  const claim = state.life.office.spell?.claim ?? 0;
  const back = Math.round(claim * share);
  return patchSpell({ ...state, balanceInr: state.balanceInr + back }, { claim: 0 });
};

export const PARTS: readonly Part[] = [
  {
    id: 'home', from: 'Mum', day: 0, minute: 0, text: () => 'You are picking up. At this hour. Is the office on fire?',
    answers: [
      { label: 'I lost my job, Mum', says: 'Did you eat? Eat first. Then we will be angry at them together.', effects: { fun: 10, friends: { mom: 60 }, cash: 1000 }, does: tell('yes') },
      { label: 'They let us go early today', says: 'How nice of them. Give the boss my regards.', effects: { fun: -6 }, does: lie },
      { label: 'I will ring you later', says: 'You said “later” like your father says “fine”.', does: tell('not yet') },
    ],
  },
  {
    id: 'aunty', from: 'Sushma aunty', day: 1, minute: 600, text: () => 'You are home on a weekday. I ask nothing. I have only told four people.',
    answers: [
      { label: 'I am between jobs, aunty', says: 'My nephew was between jobs. Now he is between wives. Take some food.', effects: { groceries: 1, friends: { aunty: 25 }, fun: 4 } },
      { label: 'I am working from home', says: 'On the roof? In those shorts?', effects: { fun: 2 } },
    ],
  },
  {
    id: 'uncle', from: 'Mishra uncle', day: 1, minute: 1080, text: () => 'Thirty-four years in one office. The secret? Never learn the new system.',
    answers: [
      { label: 'What would you do now, uncle?', says: 'Iron one shirt. A man with one ironed shirt is already half employed.', effects: { friends: { uncle: 25 }, xp: { charm: 6 } } },
      { label: 'Times have changed', says: 'They told me that in 1988. Then they asked me where the key was.', effects: { fun: 3 } },
    ],
  },
  {
    id: 'colleague', from: 'An old number', day: 2, minute: 660,
    text: (state) => `It is ${nameOf(oldFriend(state))}. The place is quiet without you. I gave your number to somebody. Do not be modest at them.`,
    answers: [
      { label: 'Thank you. Really', says: 'Bring me something from their pantry. Wear the shirt.', effects: { fun: 10 }, does: wordOfMouth },
      { label: 'I can manage alone', says: 'I know. I gave them the number anyway.', does: wordOfMouth },
    ],
  },
  {
    id: 'claim', from: 'Labour office', day: 2, minute: 780, when: ({ claim }) => claim > 0, text: () => 'You are the ninth from that floor this morning. Did anybody keep a list?',
    answers: [
      { label: 'Dolly wrote everything down', says: 'Eleven pages, with times. I would like to hire Dolly. Here is most of your money.', does: claimBack(0.8) },
      { label: 'I have my payslips', says: 'Then you have half a case and half your money. The slide is being auctioned.', does: claimBack(0.5) },
    ],
  },
  {
    id: 'maa', from: 'Mum', day: 3, minute: 1140, when: ({ told }) => told !== 'yes', text: () => 'I rang the office to wish your boss a happy birthday. A lady said you are “no longer with us”. I sat down first.',
    answers: [
      { label: 'I am sorry. I should have told you', says: 'I am your mother, not your landlady. Tell me first, next time.', effects: { friends: { mom: 20 }, fun: 6, cash: 600 }, does: tell('yes') },
      { label: 'I did not want to worry you', says: 'I worry anyway. This way I do it without the facts.', effects: { friends: { mom: 10 } }, does: tell('yes') },
    ],
  },
  {
    id: 'morning', from: 'Raghu', day: 4, minute: 540, text: () => 'Third cup, and it is not even ten. Sit. My cousin guards the door at a call centre. They always need somebody who can stay calm.',
    answers: [
      { label: 'Tell him I am very calm', says: 'He says you sound calm from here.', effects: { friends: { chai_tapri: 20 }, fun: 4 }, does: wordOfMouth },
      { label: 'I am enjoying the mornings', says: 'Good. Most people only drive past them.', effects: { fun: 12, friends: { chai_tapri: 10 } } },
    ],
  },
];

/** The next part, if it is time for it. Parts that do not apply are passed over. */
export function partDue(state: SimState): Part | null {
  const { spell } = state.life.office;
  if (!spell || state.career.next) return null;
  const part = PARTS.slice(spell.beat).find(({ when }) => !when || when(spell));
  if (!part) return null;
  const day = spell.since + part.day;
  return state.day > day || (state.day === day && state.minuteOfDay >= part.minute) ? part : null;
}

export function answerPart(state: SimState, part: Part, index: number): SimState {
  const { effects = {}, does = (s: SimState) => s } = part.answers[index];
  return patchSpell(does(applyEffects(state, effects)), { beat: PARTS.indexOf(part) + 1 });
}

/** The agency that always needs somebody. A floor under the story. */
export function safetyNet(state: SimState): SimState | null {
  const next = agencyOffer(state);
  return next && message(next, 'Agency', `We have something for you${offers(next).length ? ` at ${offers(next)[0].address.toLowerCase()}` : ''}. It is honest work and the tea is free. Have a look in your Work app.`);
}
