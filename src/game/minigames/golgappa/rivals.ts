import type { FaceKey } from '../../art/treats/cast.ts';

/** How somebody else eats against the clock. */
export interface Rival {
  name: string;
  /** What the street says about them. */
  known: string;
  /** Seconds for one puff, once the seller is in a hurry too. */
  pace: number;
  /** Share of puffs that are properly full. */
  full: number;
  /** Share from the red pot. */
  chilli: number;
  /** What chilli does to them, as a share of what it does to a beginner. */
  burns: number;
  prize: number;
  /** Said before, when they win and when they lose. */
  hello: string;
  won: string;
  lost: string;
  look: FaceKey;
}

/** From a boy with one loose tooth to somebody nobody has ever seen drink water. */
export const RIVALS: readonly Rival[] = [
  {
    name: 'Golu', known: 'Aged nine. One loose tooth.', pace: 3.1, full: 0.35, chilli: 0, burns: 1, prize: 100,
    hello: 'I have already had dinner. Twice.', won: 'You eat like my father. Slowly and with bills.', lost: 'My tooth came out! I win something else!', look: 'golu',
  },
  {
    name: 'Mrs Kulkarni', known: 'Counts her change and yours.', pace: 2.6, full: 0.7, chilli: 0.1, burns: 0.9, prize: 150,
    hello: 'I am only here because he owes me one puff since March.', won: 'Now he owes me nothing. I feel empty.', lost: 'Well eaten. You hold your elbow too high.', look: 'kulkarni',
  },
  {
    name: 'Constable Rathi', known: 'Eats on duty, between duties.', pace: 2.2, full: 0.6, chilli: 0.35, burns: 0.85, prize: 200,
    hello: 'If anybody asks, this is an inspection.', won: 'The inspection found everything in order. Seven times.', lost: 'I will have to write this down as a traffic matter.', look: 'rathi',
  },
  {
    name: 'Colonel Sethi, retired', known: 'Chews in step.', pace: 1.72, full: 0.85, chilli: 0.3, burns: 0.7, prize: 300,
    hello: 'We attack at the first puff. We do not stop for tears.', won: 'Good effort. Dismissed. Drink something.', lost: 'I have been defeated once before. By my wife. Also here.', look: 'colonel',
  },
  {
    name: 'Chilli Rani', known: 'Carries her own red pot.', pace: 1.52, full: 0.7, chilli: 0.85, burns: 0.42, prize: 400,
    hello: 'Is this the hot one? I thought it was water.', won: 'You are crying. It suits you. Come again.', lost: 'My eyes are wet. This is new. Is this what people have?', look: 'rani',
  },
  {
    name: 'Grandma Shanti', known: 'Unbeaten since 1987. Nobody has seen her chew.', pace: 1.22, full: 0.95, chilli: 0.5, burns: 0.3, prize: 1000,
    hello: 'Sit straight, child. Have you eaten?', won: 'You are too thin. That is all it is.', lost: 'Finally. Now I can go home and have dinner.', look: 'shanti',
  },
];
export const LEGEND = RIVALS.length - 1;
export const rivalAt = (tier: number): Rival => RIVALS[Math.max(0, Math.min(LEGEND, tier))];
