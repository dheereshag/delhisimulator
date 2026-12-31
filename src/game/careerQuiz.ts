import { rupees } from './format.ts';
import type { Manner } from './life/office/people.ts';

export interface Talk { kind: 'talk'; text: string; answers: { text: string; manner: Manner }[] }
export interface Skill { kind: 'skill'; text: string; answers: [string, string, string]; correct: number; hint: string }
export type Question = Talk | Skill;
export type Level = 'junior' | 'lead' | 'senior';

export const levelFor = (rank: number): Level => rank <= 1 ? 'junior' : rank <= 3 ? 'lead' : 'senior';

/** A question and three ways to answer it. The first word of each line is its manner. */
function talk(text: string, ...lines: `${Manner}: ${string}`[]): Talk {
  const answers = lines.map((line) => {
    const cut = line.indexOf(':');
    return { manner: line.slice(0, cut) as Manner, text: line.slice(cut + 2) };
  });
  return { kind: 'talk', text, answers };
}

const EVERYBODY: readonly Talk[] = [
  talk('Tell me about yourself. Not the CV, I have the CV.', 'honest: I fix things that are nearly right', 'bold: I am the reason your best person can go on holiday', 'funny: The CV is the better one of us'),
  talk('Why do you want to work here?', 'smooth: People speak well of this place. Even the ones who left', 'exact: Three reasons. The work, the hours, the bus stop', 'honest: My last job stopped surprising me'),
  talk('What is your greatest weakness?', 'funny: Questions like this one', 'honest: I say yes too fast and regret it at my own speed', 'exact: Estimates. I am late by a fifth, so I add a fifth'),
  talk('Where do you see yourself in five years?', 'bold: In your chair. You will have a better one', 'smooth: Still learning, ideally from people like you', 'honest: Somewhere with a window'),
  talk('How do you handle pressure?', 'exact: I make a list and do the ugliest thing first', 'funny: Have you ridden a scooter in this city?', 'bold: I ask for more of it'),
  talk('A colleague takes the credit for your work.', 'honest: I tell them. Once, quietly, that day', 'smooth: I thank them in public for presenting it so well', 'bold: I present the next one myself'),
  talk('You are late. The bridge is closed. What do we hear?', 'exact: A call before nine, with a time you can believe', 'honest: That I should have left earlier', 'funny: The bridge, mostly. It is very loud'),
  talk('What did you learn from a mistake?', 'honest: That it is cheaper to say it the same day', 'exact: To test with the empty file as well', 'funny: Which button that was'),
  talk('What would your last boss say about you?', 'smooth: That the door is open', 'honest: That I ask why too often', 'bold: Ask him. I will wait'),
  talk('Do you prefer to work alone or with others?', 'exact: Alone until noon, together after lunch', 'smooth: With others, when the others are like yours', 'funny: Alone with others nearby, for snacks'),
  talk('We are like a family here.', 'funny: Who does the dishes?', 'smooth: Then I had better bring sweets', 'bold: I have a family. I am looking for a job'),
  talk('What do you do when you have nothing to do?', 'honest: I ask somebody who has too much', 'exact: I close the three oldest tickets', 'funny: I would like to find out'),
  talk('How do you say no to a client?', 'smooth: With a yes to something else', 'exact: With a date and a price', 'bold: With the word no'),
  talk('There is a gap in your CV.', 'honest: Yes. I was looking for this', 'funny: That is where I kept the weekend', 'smooth: I used it to become better rested than your other candidates'),
  talk('Your desk is next to somebody who hums.', 'honest: I ask what song it is, then I ask for less of it', 'funny: I learn the second voice', 'exact: Headphones. ₹400. Solved'),
  talk('What does success look like?', 'exact: Nobody rings on Sunday', 'bold: The numbers go up and my name is on them', 'honest: Going home with nothing left to hide'),
  talk('Explain your job to my grandmother.', 'funny: Madam, I tell machines they are wrong', 'exact: I make sure the right box goes to the right door', 'smooth: I do what you did, madam. I keep the house running'),
  talk('What makes you angry at work?', 'honest: When people hide a problem until it is mine', 'exact: Meetings without an end time', 'smooth: Very little, before lunch'),
  talk('Two bosses want two things by five o’clock.', 'bold: I put them in one room', 'exact: I ask both what happens at six if it is not done', 'smooth: I tell each that the other sends regards'),
  talk('How do you learn something new?', 'honest: Badly, then again', 'exact: One hour a day until it bores me', 'bold: By promising it to somebody first'),
  talk('What question did we not ask?', 'funny: Whether I would like some water', 'bold: When I can start', 'honest: Whether I am nervous. I am'),
  talk('Do you have other offers?', 'honest: Not today', 'bold: I would not come alone to a negotiation', 'smooth: None that I wear a clean shirt for'),
  talk('What is the last thing you were proud of?', 'honest: I helped a colleague look good and told nobody. Until now', 'exact: Eleven days without a wrong delivery', 'funny: I started the scooter with one kick'),
  talk('How is your work-life balance?', 'funny: They wave at each other', 'honest: Better since I stopped answering at dinner', 'exact: Nine hours, one hour, the rest is mine'),
];

const JUNIOR: readonly Talk[] = [
  talk('You do not know how to do a task. Nobody is around.', 'honest: I write down what I tried, then ask in the morning', 'bold: I try. Undo exists', 'exact: I search the old tickets first'),
  talk('A customer shouts at you about something you did not do.', 'smooth: I say sorry for the day they are having', 'honest: I listen until they breathe, then I fix it', 'funny: I shout back, inside, very politely'),
  talk('Your numbers do not match the boss’s numbers.', 'exact: I check mine twice and show the row', 'smooth: I ask him to help me find my mistake', 'bold: Mine are the ones with formulas'),
  talk('Can you make tea?', 'funny: I can make a meeting end', 'honest: Yes. We take turns, I hope', 'bold: I can make a rota'),
  talk('Somebody asks you to round up.', 'exact: To which decimal place, and in writing?', 'honest: I would rather not', 'smooth: I round up the smile and leave the number'),
  talk('What do you know about our company?', 'exact: Founded, floor, turnover. In that order', 'honest: What the internet and your receptionist told me', 'funny: The lift is slow. I had time to read the plaque'),
  talk('You finish at three. The shift ends at six.', 'honest: I say so and ask what is next', 'exact: I prepare tomorrow', 'funny: I look at one spreadsheet very seriously'),
  talk('Your password is on a sticky note.', 'honest: It was. I have learned', 'funny: It is a wrong one. For thieves', 'exact: I will change it, today, before lunch'),
  talk('How fast do you type?', 'exact: Forty words a minute, thirty-eight of them right', 'funny: Faster than I think. It shows', 'bold: Give me a keyboard'),
  talk('Somebody on your team is crying in the pantry.', 'honest: I sit down with them. The ticket can wait', 'smooth: I bring water and close the door', 'funny: I offer them the good biscuit'),
  talk('You sent an email to the wrong person.', 'honest: I tell them, and then I tell you', 'exact: Recall, apologise, write down how it happened', 'bold: I make it the right person'),
  talk('What is your favourite spreadsheet function?', 'exact: The one that says where the error is', 'funny: Undo', 'bold: The one I wrote'),
  talk('How long will you stay with us?', 'honest: As long as I am learning', 'smooth: As long as you will have me', 'exact: Two years is a fair number for both of us'),
  talk('Would you work on a Sunday?', 'honest: If it matters, and if I get the day back', 'bold: Ask me on a Thursday, with a reason', 'smooth: For a good team, now and then'),
];

const LEAD: readonly Talk[] = [
  talk('The best person on your team is always late.', 'honest: I ask why before I ask when', 'exact: I move the start to half past ten and measure the work', 'bold: I tell him the team can see it, and so can I'),
  talk('Two people in your team do not speak to each other.', 'honest: I speak to both, then all of us speak', 'funny: I seat them at the printer', 'exact: Shared task, short deadline, one screen'),
  talk('Your team missed the deadline.', 'honest: I missed it. They worked', 'exact: Here is the day we could have known', 'smooth: We delivered confidence first'),
  talk('Somebody asks for leave in the busiest week.', 'honest: I ask what it is for, and mean it', 'exact: Who covers, for how long, what slips', 'bold: Yes. A tired man is not cover either'),
  talk('You inherit a plan that cannot work.', 'bold: I say so on the first day', 'exact: I show the row where it breaks', 'smooth: I improve it until it is a different plan'),
  talk('How do you give bad feedback?', 'honest: In private, today, about one thing', 'exact: What happened, what it cost, what next time looks like', 'funny: The way I like my tea. Warm and not too long'),
  talk('A client wants it in half the time.', 'exact: Half the time buys half the list. Which half?', 'smooth: I let them choose what to love most', 'bold: Then they pay for the weekend'),
  talk('What would you do in your first week?', 'honest: Listen. Then move one chair', 'exact: One talk with each person, twenty minutes', 'bold: Cancel a meeting'),
  talk('Your team is better at the work than you are.', 'honest: Good. I hold the umbrella', 'funny: I keep the snacks and the blame', 'smooth: Then I have been lucky with people'),
  talk('Head office wants a daily report. Nobody reads it.', 'bold: I stop sending it and see who asks', 'exact: I measure who opens it, then ask', 'funny: I put a recipe in the middle'),
  talk('Somebody made a costly mistake.', 'honest: I ask what we could have built to stop it', 'exact: Timeline first, names never', 'bold: I take the call with the client myself'),
  talk('Who gets the interesting work?', 'exact: Whoever has not had it for the longest time', 'honest: Not me. That was the hard part to learn', 'bold: Whoever asks for it'),
  talk('You must let one person go.', 'honest: I would do it myself, in person, before lunch', 'bold: First I would fight the number', 'smooth: I would make three calls, so that they walk out to something'),
  talk('What do you do when you are wrong in front of everybody?', 'honest: I say “I was wrong”. It takes two seconds', 'funny: I thank everybody for coming to see it', 'exact: I correct it in the minutes'),
];

const SENIOR: readonly Talk[] = [
  talk('We have money for people or for machines. Not both.', 'honest: People. They notice when a machine is wrong', 'exact: Show me what each one costs in the third year', 'bold: Then we are selling the wrong thing'),
  talk('The branch loses money and everyone likes it there.', 'honest: I would tell them the number. They may know why', 'exact: Rent, returns, rota. It is usually the rota', 'bold: I would give it half a year and my own name'),
  talk('A newspaper calls about a mistake of ours.', 'honest: Yes, it happened. Here is what we changed', 'smooth: I would invite them for tea and the full story', 'exact: Facts by five, one voice, no adjectives'),
  talk('The owner’s nephew wants a job.', 'honest: He can apply. I will be kind', 'smooth: I would find out what he is good at. Somewhere', 'bold: He can start where I started'),
  talk('What will be wrong with this company in ten years?', 'bold: Whatever nobody dares to say in this room', 'exact: One client pays for forty percent of it', 'honest: I do not know yet. I would ask the night shift'),
  talk('How many hours do you work?', 'honest: Fewer than I used to, and better ones', 'exact: Forty-five. I measured', 'funny: My wife has the exact number. I have no wife. You see'),
  talk('A rival offers your whole team more money.', 'bold: I would ask you for the same, today', 'honest: I would ask the team what they are missing', 'smooth: I would remind them who came to their weddings'),
  talk('We expect growth of thirty percent.', 'exact: From what, by when, with whom?', 'bold: Then stop three things we do now', 'honest: I can promise ten and the truth'),
  talk('You disagree with the board.', 'honest: Before the vote, loudly. After it, I carry the box', 'smooth: I would let them discover it', 'bold: I would put it in writing and sign it'),
  talk('What have you stopped doing?', 'honest: Answering first', 'exact: Eleven reports and one weekly meeting', 'funny: Running for the lift'),
  talk('Which of our offices would you visit first?', 'exact: The one with the most sick leave', 'honest: The one that never complains', 'bold: The one you did not put on the slide'),
  talk('How do you keep good people?', 'honest: I let them go home', 'exact: I know what each of them wants next', 'smooth: I notice them before somebody else does'),
  talk('What was the hardest thing you ever cut?', 'honest: Something I had built', 'exact: A product with nine happy customers', 'funny: A birthday cake for sixty with a plastic knife'),
  talk('Why should people follow you?', 'honest: Because I say it when I am lost', 'bold: Because I go first', 'smooth: Because I know where they want to go'),
];

/** Something with a right answer. Three sets of numbers each, so nobody can learn them by heart from a friend. */
type Template = (n: number) => Omit<Skill, 'kind' | 'answers' | 'correct'> & { right: string; wrong: [string, string] };

const JUNIOR_SKILL: readonly Template[] = [
  (n) => ({ text: `Add up all expenses from B2 to B${20 + n * 10}.`, right: `=SUM(B2:B${20 + n * 10})`, wrong: [`=COUNT(B2:B${20 + n * 10})`, `=B2+B${20 + n * 10}`], hint: 'SUM takes the whole range. COUNT only counts entries' }),
  (n) => ({ text: `${20 + n * 5} returns out of ${400 + n * 100} orders. What is the return rate?`, right: '5%', wrong: ['20%', '0.5%'], hint: 'Returns divided by orders, times a hundred' }),
  (n) => ({ text: `A list has ${['Pune', 'Agra', 'Jaipur'][n]} in it eleven times. We want it once.`, right: 'Remove duplicates', wrong: ['Sort from A to Z', 'Hide the rows'], hint: 'Sorting only puts them next to each other' }),
  (n) => ({ text: `A client pays ${rupees((n + 2) * 1000)} and gets 10% off. What does the bill say?`, right: rupees((n + 2) * 900), wrong: [rupees((n + 2) * 1000 - 10), rupees((n + 2) * 1100)], hint: 'Ten percent of the bill, not ten rupees' }),
  (n) => ({ text: `One salary in the list is ₹${n + 1}. The average looks low.`, right: 'Check that row before anything else', wrong: ['Use the average anyway', 'Delete all low salaries'], hint: 'One wrong row can pull a whole average down' }),
  (n) => ({ text: `The file is called “final_v${n + 7}_new”. What do you do?`, right: 'Ask which one the boss is reading', wrong: [`Save it as final_v${n + 8}`, 'Delete the older ones'], hint: 'Nobody has ever been thanked for deleting the older ones' }),
  (n) => ({ text: `Show how ${['tea', 'juice', 'soup'][n]} sales changed over twelve months.`, right: 'A line', wrong: ['A pie with twelve slices', 'A table of all receipts'], hint: 'Time runs along a line' }),
  (n) => ({ text: `A delivery was promised for the ${n + 12}th. It will be the ${n + 14}th.`, right: 'Tell the client today', wrong: ['Tell the client on the day', 'Wait to be asked'], hint: 'Bad news keeps badly' }),
];

const LEAD_SKILL: readonly Template[] = [
  (n) => ({ text: `${180 + n * 60} tickets, 15 per person per hour, two hours. How many people?`, right: `${6 + n * 2}`, wrong: [`${12 + n * 4}`, `${3 + n}`], hint: 'Each person closes thirty in two hours' }),
  (n) => ({ text: `${90 + n * 10} come in an hour, ${75 + n * 10} get done. What is waiting after four hours?`, right: '60', wrong: ['15', `${360 + n * 40}`], hint: 'The gap of fifteen, four times' }),
  (n) => ({ text: `${46 + n} of 50 on time. The target is 97 percent.`, right: `Missed. It is ${92 + n * 2}%`, wrong: ['Met, if we round up', 'Met. Only a few were late'], hint: 'Every late one of fifty costs two points' }),
  (n) => ({ text: `A task takes one person ${n + 4} days. Would ${n + 4} people need one day?`, right: 'No. They have to talk to each other', wrong: ['Yes, that is division', 'Yes, with enough tea'], hint: 'People are not litres' }),
  (n) => ({ text: `The average wait is ${n + 4} minutes. Some people wait forty.`, right: 'Look at the slowest tenth', wrong: ['Report the average', 'Remove the forty'], hint: 'Nobody complains about an average' }),
  (n) => ({ text: `Three jobs: one hour, two hours, ${n + 5} hours. All urgent.`, right: 'Shortest first, tell the third when', wrong: ['Longest first', 'All at once'], hint: 'Two clients are happy after three hours' }),
  (n) => ({ text: `Sales rose ${n + 8}% the week you changed the logo. It was also a festival.`, right: 'Compare with last year’s festival', wrong: ['Change the logo again', 'Thank the logo'], hint: 'Two things happened. Only one of them sells sweets' }),
  (n) => ({ text: `The team has ${n + 5} people and every one is needed every day.`, right: 'Then we are one short', wrong: ['Then we are efficient', 'Then nobody gets leave'], hint: 'Somebody will have a fever in June' }),
];

const SENIOR_SKILL: readonly Template[] = [
  (n) => ({ text: `Profit is ₹${(n + 2) * 10} on every ₹100. Costs rise by ₹5. What is left?`, right: `₹${(n + 2) * 10 - 5}`, wrong: [`₹${(n + 2) * 10}`, `₹${(n + 2) * 10 + 5}`], hint: 'Unless the price moves as well' }),
  (n) => ({ text: `One client is ${30 + n * 10} percent of the income. What is that?`, right: 'A risk', wrong: ['A friendship', 'A reason to celebrate'], hint: 'If they sneeze, we are in hospital' }),
  (n) => ({ text: `A project cost ₹${(n + 2) * 100},000 so far and will never work.`, right: 'Stop. That money is gone either way', wrong: ['Finish, or it was wasted', 'Spend as much again to be sure'], hint: 'Only what it still costs matters' }),
  (n) => ({ text: `${n + 9} of 60 people left this year. They all sat on one floor.`, right: 'Visit the floor', wrong: ['Raise all salaries', 'Print a poster about loyalty'], hint: 'People leave a person more often than a company' }),
  (n) => ({ text: `Budget ${rupees((n + 1) * 1_200_000)} a year. Half of it is gone in April.`, right: 'Ask what was paid in advance', wrong: ['Stop all spending', 'Ask for more'], hint: 'January started with the whole year’s rent' }),
  (n) => ({ text: `Two branches. One sells ${n + 2} times as much with ${n + 2} times the staff.`, right: 'They are equally good', wrong: ['The big one is better', 'Close the small one'], hint: 'Divide before you decide' }),
  (n) => ({ text: `A survey says ${n + 88} percent are happy. A tenth of them answered.`, right: 'Ask the ones who did not', wrong: ['Frame it', 'Ask the happy ones why'], hint: 'Silence is also an answer' }),
  (n) => ({ text: `The new system saves ${n + 2} hours a week and takes a year to learn.`, right: 'Try it with one team first', wrong: ['Buy it for everybody', 'Never change anything'], hint: 'One team can be wrong cheaply' }),
];

const VARIANTS = 3;

/** The right answer moves about, but stays where it is for the same question. */
function build(template: Template, variant: number, index: number): Skill {
  const { text, right, wrong, hint } = template(variant);
  const correct = (index + variant) % 3;
  const answers = [...wrong];
  answers.splice(correct, 0, right);
  return { kind: 'skill', text, answers: answers as Skill['answers'], correct, hint };
}

const skills = (templates: readonly Template[]): Skill[] =>
  templates.flatMap((template, index) => Array.from({ length: VARIANTS }, (_, variant) => build(template, variant, index)));

export const QUESTIONS: Record<Level, { talk: readonly Talk[]; skill: readonly Skill[] }> = {
  junior: { talk: [...EVERYBODY, ...JUNIOR], skill: skills(JUNIOR_SKILL) },
  lead: { talk: [...EVERYBODY, ...LEAD], skill: skills(LEAD_SKILL) },
  senior: { talk: [...EVERYBODY, ...SENIOR], skill: skills(SENIOR_SKILL) },
};

/** When the last goodbye was not a good one, this comes first, whatever else is asked. */
export const REFERENCE: Record<'rough' | 'dismissed', Talk> = {
  rough: talk('I rang your last office. They said you left between two sentences.', 'honest: I did. I would not do it like that again', 'smooth: There was a lift waiting', 'bold: The second sentence was not going to be better'),
  dismissed: talk('I rang your last office. It was a short call.', 'honest: They let me go. I earned some of it', 'exact: Late, eleven times. I live nearer to a clock now', 'smooth: We wanted different things. I wanted to stay'),
};
