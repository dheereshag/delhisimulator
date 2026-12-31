import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { warm } from './people.ts';
import { credit, mark, type CreditId, type MarkId } from './standing.ts';
import { patchOffice } from './state.ts';

/** From the third rung on somebody stands at his desk every day and wants a decision. */
export interface Choice { label: string; says: string; spirit: number; credit?: CreditId; mark?: MarkId; health?: number; boss?: number }
export interface Case { from: number; text: string; choices: readonly [Choice, Choice, Choice] | readonly [Choice, Choice] }

const CASES: readonly Case[] = [
  { from: 2, text: 'Can I have Friday? It is my sister’s engagement. I know it is the busiest week.', choices: [
    { label: 'Go. I will take your tickets', says: 'I will bring you the good sweets.', spirit: 12, credit: 'covered' },
    { label: 'Half the day', says: 'Then I will see the ring, not the uncle. Fair.', spirit: 3 },
    { label: 'Not this week', says: 'All right. She will understand. I will not.', spirit: -10, boss: 10 }] },
  { from: 2, text: 'I made the mistake in the big invoice. Nobody has noticed yet.', choices: [
    { label: 'Thank you. We tell them together', says: 'I did not sleep. Now I will.', spirit: 10, credit: 'goodCall' },
    { label: 'Fix it quietly', says: 'And if they ask? All right. Quietly.', spirit: 2 },
    { label: 'Write it all down for the file', says: 'I see. Next time I will notice later.', spirit: -12 }] },
  { from: 2, text: 'Two of us want the desk by the window. We have stopped talking.', choices: [
    { label: 'A week each', says: 'A week each. With handover.', spirit: 7 },
    { label: 'Turn the desk round, both get half', says: 'We measured it. It works. It is ridiculous.', spirit: 10 },
    { label: 'I take the window', says: 'We are talking again. About you.', spirit: -4 }] },
  { from: 2, text: 'The client wants it tonight. The contract says Thursday.', choices: [
    { label: 'Thursday. I will ring them', says: 'You are my favourite person until Thursday.', spirit: 9 },
    { label: 'Stay late, all of us, pizza on me', says: 'Extra olives. We are not animals.', spirit: 4, credit: 'overtime', boss: 15 },
    { label: 'Tonight. Sort it out', says: 'Sorting. Loudly.', spirit: -12, boss: 20 }] },
  { from: 2, text: 'Head office asks for a report on how many reports we write.', choices: [
    { label: 'Send last month’s with a new date', says: 'It has been that one since 2019.', spirit: 6 },
    { label: 'Write it properly', says: 'Page forty is about page thirty-nine.', spirit: -4, boss: 15 },
    { label: 'Ask what they need it for', says: 'They do not know. They have cancelled it.', spirit: 11, credit: 'goodCall' }] },
  { from: 2, text: 'I have an offer from another company. More money. I wanted you to know first.', choices: [
    { label: 'What would make you stay?', says: 'Honestly? That question. And Tuesdays from home.', spirit: 11 },
    { label: 'Take it. You are ready', says: 'I will remember that you said that.', spirit: 5, health: -1 },
    { label: 'After all I did for you', says: 'What did you… never mind.', spirit: -14 }] },
  { from: 3, text: 'We may hire one person. The clever one is rude. The kind one is slow.', choices: [
    { label: 'The kind one. Fast can be learned', says: 'She has already made tea for the guard.', spirit: 11 },
    { label: 'The clever one, with rules', says: 'He has corrected the rules. They are better.', spirit: -3, health: 3 },
    { label: 'Neither. We wait', says: 'Then we do the work of three. Again.', spirit: -8 }] },
  { from: 3, text: 'The budget has room for one thing.', choices: [
    { label: 'Chairs', says: 'I can feel my back! It is saying thank you!', spirit: 13, health: -2 },
    { label: 'The new server', says: 'It hums in the same key as the fridge.', spirit: -2, health: 4 },
    { label: 'Give it back', says: 'They will give us less next year. As a prize.', spirit: -7, boss: 25 }] },
  { from: 3, text: 'Next week’s plan has the night shift with one person in it.', choices: [
    { label: 'Two people, or no night shift', says: 'Nobody has said that sentence in this building before.', spirit: 12, credit: 'goodCall' },
    { label: 'I will do one of the nights', says: 'You? With the big torch?', spirit: 9, credit: 'overtime' },
    { label: 'One is enough', says: 'It was enough until it was not.', spirit: -11, mark: 'badCall' }] },
  { from: 4, text: 'The owners want five percent less by March. They did not say of what.', choices: [
    { label: 'Fewer reports, fewer floors, same people', says: 'We found eleven percent in the cupboard.', spirit: 12, health: 5 },
    { label: 'No raises this year', says: 'We will tell them after lunch. No. Before.', spirit: -9, health: 6 },
    { label: 'I take a cut first', says: 'They have all heard. Nobody said a word at tea.', spirit: 14, health: 2, credit: 'goodCall' }] },
  { from: 4, text: 'A journalist is in the lobby. She has photographs of our waste bins.', choices: [
    { label: 'Show her the rest of it', says: 'She has written “surprisingly honest bins”.', spirit: 9, health: 3 },
    { label: 'No comment', says: 'The headline is “No comment”. With bins.', spirit: -5, health: -4 },
    { label: 'Offer her a tour and a biscuit', says: 'She took two. It is in the article.', spirit: 4 }] },
  { from: 5, text: 'We can open a branch by the sea or save this one. The sums say the sea.', choices: [
    { label: 'Save this one', says: 'I will tell them. May I tell them now?', spirit: 16, health: -3 },
    { label: 'The sea, and everybody may come', says: 'Harjit’s wife has already packed.', spirit: 8, health: 4 },
    { label: 'The sea', says: 'The sums will be very happy there.', spirit: -14, health: 8 }] },
];

/** For those who stayed with the work: a question nobody else can answer. */
const HARD: readonly Case[] = [
  { from: 3, text: 'The payroll is right in every row and wrong at the bottom. For eleven years.', choices: [
    { label: 'Look for a hidden row', says: 'Row 400. A Mr. Lobo. Still being paid.', spirit: 0, credit: 'solved' },
    { label: 'Add a row called “difference”', says: 'That is what the last man did.', spirit: 0, mark: 'badCall' }] },
  { from: 3, text: 'It only breaks on Thursdays after four.', choices: [
    { label: 'What else happens on Thursdays after four?', says: 'The cleaner. The plug. Oh.', spirit: 0, credit: 'solved' },
    { label: 'Switch it off on Thursdays', says: 'It works. It is not an answer, but it works.', spirit: 0 }] },
  { from: 3, text: 'Two experts say opposite things. They have both sent an invoice.', choices: [
    { label: 'Ask each what would change his mind', says: 'One of them said “nothing”. We used the other one.', spirit: 0, credit: 'solved' },
    { label: 'Take the dearer one', says: 'He is very sure. He was also sure in Lucknow.', spirit: 0, mark: 'badCall' }] },
  { from: 4, text: 'Nobody alive knows what this machine does. Can we unplug it?', choices: [
    { label: 'Unplug it for one minute and listen', says: 'The lift stopped. It is the lift.', spirit: 0, credit: 'solved' },
    { label: 'Put a sign on it', says: 'There is already a sign. It says “ask Aman”.', spirit: 0 }] },
];

export const decides = ({ career }: SimState): boolean => career.rank >= 2;

/** Today's visitor. */
export function caseOf(state: SimState): Case {
  const { rank, path } = state.career;
  const list = (path === 'expert' && rank >= 3 ? HARD : CASES).filter(({ from }) => rank >= from);
  return list[Math.floor(dayRoll(state.day, 91) * list.length)];
}

export function decide(state: SimState, choice: Choice): SimState {
  const { office } = state.life;
  let next = patchOffice(state, {
    spirit: Math.max(0, Math.min(100, office.spirit + choice.spirit)), health: Math.max(5, Math.min(100, office.health + (choice.health ?? 0))),
  });
  if (choice.boss) next = warm(next, 'boss', choice.boss);
  if (choice.credit) next = credit(next, choice.credit);
  return choice.mark ? mark(next, choice.mark) : next;
}

/** A team that likes coming in gets more done: 0.85 to 1.15 of the ticket money. */
export const teamShare = (state: SimState): number => decides(state) && state.career.path === 'lead' ? 0.85 + state.life.office.spirit * 0.003 : 1;

const SPIRITS = ['They have a group chat without you', 'They do what it says in the contract', 'They save you a biscuit', 'They would follow you into a town hall'] as const;
export const spiritWords = ({ life: { office } }: SimState): string => SPIRITS[Math.min(3, Math.floor(office.spirit / 26))];
