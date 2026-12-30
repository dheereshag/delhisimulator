import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { photoRemark, type Country } from '../papers.ts';
import { VISAS } from '../papers/visas.ts';
import { ticketOf } from './state.ts';

export interface Question { text: string; options: readonly string[]; right: number; /** What a wrong answer gets him. */ wrong: string }

export const COUNTRY_NAMES: Record<Country, string> = { japan: 'Japan', switzerland: 'Switzerland', singapore: 'Singapore', emirates: 'the Emirates', britain: 'Britain' };
export const nameOf = (country: Country): string => COUNTRY_NAMES[country];

/** Moves the right answer to a place that changes with the day. */
function mixed(day: number, salt: number, { options, right, ...rest }: Question): Question {
  const by = Math.floor(dayRoll(day, salt) * options.length);
  return { ...rest, options: options.map((_, i) => options[(i + by) % options.length]), right: (right - by + options.length) % options.length };
}

/** The man at the door of the building. He has seen everything except the inside. */
export const atTheDoor = ({ day }: SimState): Question => mixed(day, 781, {
  text: 'Ticket and identity. Quickly, there is a wedding party behind you.',
  options: ['Ticket on the phone, passport open', 'Passport, and the electricity bill', 'A photograph of the ticket', 'My mother can confirm everything'],
  right: 0,
  wrong: 'That is not a passport, sir. That is a story. Next to the pillar, please, and look again.',
});

const work = ({ career }: SimState): string => career.company ? 'I work in an office. It has a chair' : 'This and that, on two wheels';

const decoys = (country: Country): string[] => Object.values(COUNTRY_NAMES).filter(name => name !== COUNTRY_NAMES[country]);

/** Three of these at the border, in an order that changes. */
export function atTheBorder(state: SimState): Question[] {
  const ticket = ticketOf(state);
  if (!ticket) return [];
  const { country, from, until, business } = ticket;
  const days = until - from + 1;
  const elsewhere = decoys(country);
  const list: Question[] = [
    { text: 'Where to?', options: [nameOf(country), elsewhere[state.day % 4], 'Away', 'Gate nine'].map(capital), right: 0, wrong: 'Your visa thinks otherwise. I will ask the visa again.' },
    { text: 'For how long?', options: [`${days} days`, `${days + 9} days`, 'As long as it is nice', 'Until the money is gone'], right: 0, wrong: 'The ticket says something else. One of you will have to change.' },
    { text: 'Purpose?', options: business ? ['Work. They have a projector', 'Holiday, mostly', 'To find myself', 'The airport was on the way'] : ['Holiday', 'Work, holiday, whatever there is', 'To find myself', 'The airport was on the way'], right: 0, wrong: 'There is a box for that, and it is smaller than your answer.' },
    { text: 'What do you do here?', options: [work(state), 'I would rather not say', 'I am looking into it', 'What does anybody do here?'], right: 0, wrong: 'I ask because the form asks. Once more, for the form.' },
    { text: 'This is you?', options: ['It is, sir. The light was bad', 'In a way', 'My cousin', 'Who else would want to be?'], right: 0, wrong: photoRemark(state) ?? 'I will look at both of you for a while.' },
  ];
  const start = Math.floor(dayRoll(state.day, 782) * list.length);
  return [0, 1, 2].map(i => mixed(state.day, 783 + i, list[(start + i * 2) % list.length]));
}

const capital = (text: string): string => text[0].toUpperCase() + text.slice(1);

const HELLO: Record<Country, readonly [string, string]> = {
  japan: ['Welcome. First time in Japan?', 'We bow at the same time, twice, and neither of us knows how to stop.'],
  switzerland: ['Good morning. The plane was four minutes late. Please excuse this.', 'He stamps exactly inside the box. I have never seen that before.'],
  singapore: ['Welcome. Any chewing gum?', 'I say no with the face of a man who has just swallowed one.'],
  emirates: ['Welcome, my friend. Habitually late, or only today?', 'His village is forty kilometres from Mum’s. The stamp takes ten minutes, and I would not have missed one of them.'],
  britain: ['Good morning. And you are planning to leave again, are you?', 'I say yes, very much. She seems a little hurt.'],
};

/** On the other side, where they ask with more room between the words. */
export function atTheirBorder(state: SimState, country: Country): Question[] {
  const ticket = ticketOf(state);
  const days = ticket ? ticket.until - ticket.from + 1 : 4;
  return [
    mixed(state.day, 791, { text: HELLO[country][0], options: country === 'singapore' ? ['No, none', 'Not any more', 'Would you like one?'] : country === 'britain' ? [`In ${days} days, yes`, 'Let us see how it goes', 'Should I?'] : ['Yes. I am very happy to be here', 'I have seen the film', 'It depends who asks'], right: 0, wrong: 'He writes something down. It is longer than what I said.' }),
    mixed(state.day, 792, { text: 'Where are you staying?', options: ['The address is on this paper', 'With a cousin, somewhere', 'Is that not included?'], right: 0, wrong: `“${VISAS[country].name}” is not an address, I am told.` }),
  ];
}
export const helloLine = (country: Country): string => HELLO[country][1];

/** On the way home nobody asks where he stays. */
export const atHome = ({ day }: SimState): Question => mixed(day, 795, {
  text: 'Coming home?', options: ['Yes, sir', 'It looks like it', 'What did I miss?'], right: 0, wrong: 'Everything. It is all still here. Next!',
});
