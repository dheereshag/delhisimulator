import { raining, weatherOn } from '../weather.ts';
import { seasonOf, festivalOn } from '../calendar.ts';
import type { SimState } from '../types.ts';
import type { StationId } from './stations.ts';

/** What the announcer says when somebody tunes in. */
const LINES: Record<StationId, readonly string[]> = {
  akash: [
    'You are listening to Radio Raga. Please do not clap at the wrong place.',
    'The next piece lasts forty minutes. The traffic lasts longer.',
    'This raga is meant for this hour. If you are late, that is between you and the raga.',
    'Our tabla player is stuck at the crossing. He is practising on the dashboard.',
  ],
  dhol: [
    'Big Drum FM. If your neighbour has not complained, turn it up.',
    'This one goes out to Bittu, from Bittu. Happy birthday, Bittu.',
    'Shoulders up, both of them. Yes, sir, you on the scooter. Hands on the handlebar.',
    'Ninety-two point seven. The seven is for the number of songs we own.',
  ],
  lofi: [
    'You have been on this slide for an hour. It is fine. It is a good slide.',
    'Chai and Lo-fi. No talking. Except this.',
    'Drink some water. Your mother asked us to say it.',
    'Somewhere, someone is also awake, also pretending to work. Hello.',
  ],
  geet: [
    'A letter from Mrs. Kapoor of Janakpuri: “Play the one with the horse cart.” Mrs. Kapoor, always.',
    'This song was recorded in a single take, because the studio had a single fan.',
    'Your landlady is singing along. You can hear her through the wall.',
    'Old Gold. When films had intervals and heroes had handkerchiefs.',
  ],
};

export function hostLine(state: SimState, station: StationId, roll: number): string {
  const festival = festivalOn(state.day);
  if (festival && roll > 0.6) return `A very happy ${festival.name} to everyone listening, and to everyone being made to listen.`;
  if (raining(state.day, state.minuteOfDay) && roll > 0.5) return 'It is raining in Delhi. Every road is now a different road. Drive gently.';
  const { aqi } = weatherOn(state.day);
  if (aqi > 350 && roll > 0.8) return `The air is at ${aqi} today. We are broadcasting from indoors.`;
  if (seasonOf(state.day).id === 'summer' && roll > 0.8) return 'It is hot. The announcer has nothing to add.';
  const lines = LINES[station];
  return lines[Math.floor(roll * 997) % lines.length];
}
