import type { Card } from '../../bridge.ts';

/** After practice, on his own. */
export const ALONE = [
  'Rohit says wide of the bat is where hope lives.', 'My shoulder has opinions about tomorrow.', 'Somewhere a window is still in one piece. Progress.',
  'I am getting better. The wall is not impressed.', 'I used to do this every evening. I had forgotten why. Now I remember.',
];

/** He walked off in the middle. */
export const LEFT = ['I had to go. That is what everybody says when they are losing.', 'Rohit is finishing my over. He is also finishing my reputation.'];

export const AFTER = {
  won: [
    'We won. Nobody will remember by Thursday. I will.', 'Golu wants the ball framed. It has half a side left.', 'We shook hands like people who had not been shouting.',
    'Rohit said “not bad”. I have been thinking about it for ten minutes.',
  ],
  lost: [
    'We lost. The scorebook is Rohit’s, so we may have won.', 'Everybody has a theory about my shot. My mother had one by phone.', 'Two overs. It felt like nine years.',
    'We lost and walked home together anyway. That is most of it.',
  ],
} as const;

/** Said once each, on the way up. */
export const PROMOTED = [
  'We beat children. Their mothers have been informed.', 'The uncles want a rematch, in writing.', 'Imran is buying his own team chai. He says it is a business expense.',
  'They have added my bowling to the syllabus.', 'The police have let us off with a warning.', 'The band played for us on the way out. In tune, mostly.',
  'We beat people in actual whites. Rohit has not spoken for a full minute.',
];

export const CARD: Card = {
  title: 'Sector 9 have lost', kicker: 'Forty-one wins, and then Lane 9', icon: 'trophy', tone: 'gold', button: 'Sit down on the grass',
  lines: [
    'Lucky walked over, shook my hand and did not let go for a while. “Tell me what you did,” he said. “I want to write it down.”',
    'Golu asked if this makes him a champion. Nobody could find a reason why not.',
    'Rohit bought eight teas and paid without looking at the bill, which I have never seen before.',
  ],
};
