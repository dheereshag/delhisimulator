import type { WashId } from '../../hygiene.ts';

/** What he thinks of the result, a different one every day. */
export const FRESH: Record<WashId, readonly string[]> = {
  brush: ['Minty. I could talk to anybody now, from quite close.', 'Two minutes, both sides, all thirty-two. My dentist would cry.', 'Fresh. The mirror has stopped leaning away.', 'My teeth and I are on good terms again.'],
  shower: ['Clean. The street has a whole day to undo it.', 'I sang one verse. The tiles liked it.', 'Clean behind the ears as well. Mum can feel it from there.', 'I went in as a commuter and came out as a person.'],
  shampoo: ['Clean hair. It has gone soft and stopped taking orders.', 'Squeaky. I checked, and it does squeak.', 'My hair has forgiven me for the scooter.', 'That was half the ring road, going down the drain.'],
  perfume: ['Two puffs. Three would be an announcement.', 'I smell like somebody with a plan.', 'Fresh as a lift in a good hotel.', 'One puff for me, and one for the Metro.'],
};

/** Everybody washes a head, whatever is on it. */
export const POLISHED = 'Polished. The tube light can see itself.';

/** Nothing here for him until tomorrow. */
export const DONE = [
  'Brushed, washed and scented. There is nothing left of me to clean today.', 'I am as clean as I get. See you tomorrow, soap.',
  'All done for today. The next person can have the tap.', 'Any cleaner and my ID photo would stop working.',
] as const;
