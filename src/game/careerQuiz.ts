import type { Menu } from './types.ts';

interface Question {
  text: string;
  answers: [string, string, string];
  correct: number;
  hint: string;
}

const study: Question[] = [
  {
    text: 'Excel · Add all expenses from B2 through B20.',
    answers: ['=COUNT(B2:B20)', '=SUM(B2:B20)', '=B2+B20'], correct: 1,
    hint: 'SUM adds the full range. COUNT only counts numeric entries.',
  },
  {
    text: 'SQL · Keep only orders delivered to Delhi.',
    answers: ["WHERE city = 'Delhi'", 'ORDER BY city', 'GROUP BY city'], correct: 0,
    hint: 'WHERE filters rows. Sorting leaves every city in the result.',
  },
  {
    text: 'Dashboards · 20 returns out of 400 orders. Return rate?',
    answers: ['20%', '0.5%', '5%'], correct: 2,
    hint: 'Divide returns by orders, then multiply by 100.',
  },
  {
    text: 'Planning · 180 tickets, 15 per agent per hour, two hours. Minimum agents?',
    answers: ['12', '6', '9'], correct: 1,
    hint: 'Each agent closes 30 tickets across both hours.',
  },
  {
    text: 'Queues · Intake is 90 an hour. The team clears 75. Backlog after 4 hours from zero?',
    answers: ['60', '15', '300'], correct: 0,
    hint: 'Multiply the hourly gap by the number of hours.',
  },
  {
    text: 'Targets · 48 of 50 cases met the deadline. Did we meet a 97% target?',
    answers: ['Yes, round up', 'Yes, 98%', 'No, 96%'], correct: 2,
    hint: '48 divided by 50 is 0.96. Two cases cost four percentage points.',
  },
];

const interviews: Question[] = [
  {
    text: 'Our sales doubled after joining orders to line items. What do you check first?',
    answers: ['Send the good news', 'Repeated order totals', 'Delete half the rows'], correct: 1,
    hint: 'One order can have several line items. Check the join before summing.',
  },
  {
    text: 'A queue grows by 24 cases per hour. Each extra agent handles 8 per hour. How many to shrink it?',
    answers: ['Two', 'Three', 'Four'], correct: 2,
    hint: 'Three only stops the growth. A fourth starts reducing the backlog.',
  },
];

export function question(rank: number, lessons: number, interview: boolean): Question {
  return interview ? interviews[rank] : study[rank * 3 + lessons];
}

export function questionMenu(quiz: Question, interview: boolean): Menu {
  return {
    title: (interview ? 'Interview · 45 min · ' : 'Study · 30 min · ') + quiz.text,
    options: quiz.answers.map((label, index) => ({ id: String(index), label, icon: 'study' })),
  };
}
