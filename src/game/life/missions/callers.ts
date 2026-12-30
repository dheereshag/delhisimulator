import type { FriendId } from '../social.ts';

/** Who rings, what for, and what they are worried about when they are not ringing. */
export interface Caller {
  name: string;
  /** Everything he is told about them in Calls. */
  about: string;
  /** What they say once he has a standing with them. */
  worry: string;
  /** Where the good will goes as well when they are friends of his already. */
  friend?: FriendId;
}

export const CALLERS = {
  raghu: { name: 'Raghu', about: 'Tea stall. Knows who needs a hand before they do.', worry: 'My son wants to study machines. I want him to. The two of us cannot say it to each other.', friend: 'chai_tapri' },
  imran: { name: 'Imran', about: 'Rides for Zaldi. Rings when two wheels are the answer.', worry: 'My sister sleeps when I am home. If I stop riding, she stops sleeping.', friend: 'imran' },
  savitri: { name: 'Savitri', about: 'Thirty-four years in the Permit House, retired. Still reads every form to the end.', worry: 'I signed eleven thousand files. I remember nine. It is not the nine that keep me awake.' },
  bittu: { name: 'Bittu', about: 'Dream Address Property. Has never shown anybody a small room.', worry: 'I sell homes all day. I sleep in the office, behind the map.' },
  farida: { name: 'Farida', about: 'Plans weddings. Has cried at none and saved forty.', worry: 'I know how every family sounds when the music stops. I go home and leave the radio on.' },
  dharampal: { name: 'Dharampal', about: 'Farmer in Yellowfield. Owns land, a buffalo and most of the opinions.', worry: 'My boys are in the city. They ring on Sundays. I tell them the harvest is good, whatever it is.' },
  priya: { name: 'Priya', about: 'A colleague, or she was going to be one. Sees things before they are announced.', worry: 'Everybody asks me to fix it. I would like to be asked how it is.', friend: 'priya' },
  guddi: { name: 'Guddi', about: 'Your sister. Eighteen, and in charge.', worry: 'If I come to the city, who will argue with Mum? She needs the exercise.', friend: 'guddi' },
  aunty: { name: 'Sushma aunty', about: 'The landlady. Has formed committees about less.', worry: 'Thirty years I have called it my house. I have never seen that written down.', friend: 'aunty' },
  leela: { name: 'Leela', about: 'A nurse from the hostel in the lane. Sleeps by day, or tries.', worry: 'They say you get used to the snow. Nobody says what you do with the quiet.' },
  dsouza: { name: 'Ms. D’Souza', about: 'Recruiter. Keeps a list, and you are on it now.', worry: 'I find people work all day. My own brother will not send me his papers.' },
} as const satisfies Record<string, Caller>;

export type CallerId = keyof typeof CALLERS;
export const CALLER_IDS = Object.keys(CALLERS) as CallerId[];
