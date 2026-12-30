import type { FaceKey } from '../../art/treats/cast.ts';

export interface Wrestler {
  name: string;
  known: string;
  /** Seconds he shows what he is about to do, and seconds between two ideas. */
  tell: number;
  rest: number;
  /** How hard he pulls, and how much of him there is to move. 1 is Aman on his first day. */
  power: number;
  weight: number;
  /** Share of leans that are meant, and share that turn into something else halfway. */
  bite: number;
  feint: number;
  /** How much quicker and trickier the first fall makes this one, as a share. */
  pride: number;
  she?: boolean;
  /** What the coach says about him, and what he says himself afterwards. */
  tip: string;
  won: string;
  lost: string;
  look: FaceKey;
}

/** The ladder of the wrestling pit. Everybody on it shakes hands before and drinks milk after. */
export const WRESTLERS: readonly Wrestler[] = [
  {
    name: 'Chotu', known: 'Sixteen. Milk moustache.', tell: 1.25, rest: 0.95, power: 0.7, weight: 0.8, bite: 0.5, feint: 0, pride: 0,
    tip: 'He is telling you everything. Listen with your eyes.', won: 'I have never beaten a grown-up before! Can we do it again? Can my mother watch?', lost: 'You are heavy for an office person. That is a compliment.', look: 'chotu',
  },
  {
    name: 'Deepak', known: 'Carries gas cylinders up four floors.', tell: 1.1, rest: 0.85, power: 1, weight: 1.1, bite: 0.65, feint: 0, pride: 0.06,
    tip: 'He only knows forward. Do not stand where he is going.', won: 'You are lighter than a cylinder. Also quieter.', lost: 'A cylinder never did that to me.', look: 'deepak',
  },
  {
    name: 'Jaspreet', known: 'District champion. Trains before her shift.', tell: 0.86, rest: 0.7, power: 1.2, weight: 1.25, bite: 0.7, feint: 0.12, pride: 0.1, she: true,
    tip: 'She goes for legs. If she drops, you were down there first.', won: 'You looked at my hands. I do not wrestle with my hands.', lost: 'Good. You waited. Nobody ever waits.', look: 'jaspreet',
  },
  {
    name: 'Salim', known: 'A postman. Leans one way and delivers the other.', tell: 0.84, rest: 0.7, power: 1.25, weight: 1.4, bite: 0.65, feint: 0.4, pride: 0.12,
    tip: 'His first lean is a letter for next door. Wait for the second.', won: 'Wrong address, my friend.', lost: 'Delivered. Signed for. Well done.', look: 'salim',
  },
  {
    name: 'Big Somu', known: 'A milkman. Drinks what he does not sell.', tell: 0.95, rest: 0.75, power: 1.55, weight: 1.9, bite: 0.75, feint: 0.1, pride: 0.1,
    tip: 'You do not move Somu. You let Somu move, and you help.', won: 'Sorry. Are you all right? Sorry. Have some milk.', lost: 'I saw the sky! I had forgotten about it.', look: 'somu',
  },
  {
    name: 'Kartar', known: 'The coach’s nephew. Has not been thrown since school.', tell: 0.7, rest: 0.6, power: 1.6, weight: 1.75, bite: 0.75, feint: 0.32, pride: 0.16,
    tip: 'I taught him. So I am not going to tell you anything. Watch his hips.', won: 'You nearly had me. I will tell people it was not nearly.', lost: 'Uncle is smiling. He did not smile at my wedding.', look: 'kartar',
  },
];
export const TOP = WRESTLERS.length - 1;

/** He only comes for the tournament, by bus, with his own soap. */
export const LION: Wrestler = {
  name: 'The Lion of Meerut', known: 'Eleven silver maces. Signs autographs with his thumb.', tell: 0.64, rest: 0.55, power: 1.75, weight: 1.9, bite: 0.8, feint: 0.35, pride: 0.18,
  tip: 'Breathe. He has the same number of shoulders as everybody else.', won: 'You are strong here, and here. Come to Meerut. I will show you the rest.', lost: 'Who taught you? Take me to him. I want to touch his feet, and then I want a rematch.', look: 'lion',
};
/** -1 is the Lion. */
export const wrestlerAt = (tier: number): Wrestler => tier < 0 ? LION : WRESTLERS[Math.min(TOP, tier)];

const HERS: Record<string, string> = { he: 'she', his: 'her', him: 'her', He: 'She', His: 'Her', Him: 'Her' };
/** The coach's sentences are written about a man. */
export const about = (words: string, { she }: Wrestler): string => she ? words.replace(/\b(he|his|him)\b/gi, word => HERS[word]) : words;
