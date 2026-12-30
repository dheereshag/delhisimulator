import { festivalOn, seasonOf } from '../../calendar.ts';
import { isSunday } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { skyAt } from '../../weather.ts';
import type { TripId } from './places.ts';

type When = Pick<SimState, 'day' | 'minuteOfDay'>;
interface Note { text: string; if: (hour: number, sunday: boolean, season: string) => boolean }

/** What a neighbour would say if one asked whether it was worth going now. The first that fits. */
const NOTES: Readonly<Record<TripId, readonly Note[]>> = {
  chandni: [
    { text: 'The shops are asleep. The pigeons are not.', if: hour => hour < 10 }, { text: 'Fires in the lane, quilts, and people who will move up.', if: (hour, _, season) => hour >= 18 && ['winter', 'smog'].includes(season) },
    { text: 'The light is on the roofs until half past six.', if: hour => hour >= 15.5 && hour < 18 }, { text: 'The bread is hot. The queue is hotter.', if: hour => hour >= 11 && hour < 23 }, { text: 'Mostly shut, and very beautiful.', if: () => true },
  ],
  indiagate: [
    { text: 'The laughing club, and nobody else.', if: hour => hour < 9 }, { text: 'The lights come on at a quarter past six.', if: hour => hour >= 15 && hour < 17.5 }, { text: 'Lit up, and so are the toys.', if: hour => hour >= 17.5 && hour < 22 },
    { text: 'Every family in Delhi, with a mat.', if: (_, sunday) => sunday }, { text: 'Swans until seven. Shade on the left.', if: () => true },
  ],
  cp: [
    { text: 'Empty columns. Good for walking on the lines.', if: hour => hour < 10 }, { text: 'Kabir is singing by the cinema until half past nine.', if: hour => hour >= 16 && hour < 21 }, { text: 'Office people, eating standing up.', if: (hour, sunday) => !sunday && hour >= 12 && hour < 14 }, { text: 'Books outside, milk in glass, music from eleven.', if: () => true },
  ],
  hauzkhas: [
    { text: 'Mist on the lake, and three deer who own it.', if: hour => hour < 9 }, { text: 'The good light starts at half past four.', if: hour => hour >= 14 && hour < 17 }, { text: 'A band that knows half a song.', if: (hour, sunday) => sunday && hour < 18 },
    { text: 'The boats are in. The fireflies are out.', if: (hour, _, season) => hour >= 18.5 && ['summer', 'monsoon', 'spring'].includes(season) }, { text: 'The boats are in. It is very quiet.', if: hour => hour >= 18.25 }, { text: 'Boats until a quarter past six.', if: () => true },
  ],
  dillihaat: [
    { text: 'Opens at half past ten. The potter is having tea.', if: hour => hour < 10 }, { text: 'The puppets start at four.', if: hour => hour >= 14 && hour < 16 }, { text: 'Dancers until nine, kitchens until half past.', if: hour => hour >= 11 }, { text: 'Dancing from noon. Come hungry.', if: () => true },
  ],
};

/** The place as it will be when the train gets there. */
export function whatsOn(place: TripId, { day, minuteOfDay }: When, minutes: number): string {
  const hour = (minuteOfDay + minutes) / 60;
  if (skyAt(day, Math.min(1439, minuteOfDay + minutes)).rain > 0.3) return 'It is going to rain on you there. It is also going to rain on you here.';
  const festival = festivalOn(day);
  if (festival && hour > 17) return `${festival.name}, with all the lights on.`;
  return NOTES[place].find(note => note.if(hour, isSunday(day), seasonOf(day).id))!.text;
}
