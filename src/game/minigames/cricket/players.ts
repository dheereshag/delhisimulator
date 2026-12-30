import type { Kit } from '../../art/cricket/figure.ts';

/** What somebody brings to the match. Shares run from 0 to 1. */
export interface Player {
  name: string;
  kit: Kit;
  /** How well he sees the ball and times it. */
  eye: number;
  /** 1 is what an ordinary grown-up gets out of a bat. */
  power: number;
  /** Metres a second between the wickets. */
  pace: number;
  /** How often he goes for the big one when he does not have to. */
  risk: number;
  /** The side he likes: -1 to the left, 1 to the right. */
  side: -1 | 0 | 1;
  /** Said about him when he walks in. */
  known: string;
}

const JEANS = '#3b4252';
const ours = (kit: Partial<Kit>): Kit => ({ shirt: '#6f97b5', pants: JEANS, trim: '#e8c34a', ...kit });

/** Lane No. 9: whoever was free. The player bats for all of them. */
export const LANE_NINE: readonly Player[] = [
  { name: 'Aman', kit: ours({ skin: '#b97f56', number: '9' }), eye: 0.55, power: 1, pace: 6, risk: 0.5, side: 0, known: 'You. No pressure' },
  { name: 'Rohit', kit: ours({ shirt: '#5f86a8', skin: '#a87048', cap: '#26303f', glasses: true, number: '1' }), eye: 0.65, power: 1.04, pace: 5.6, risk: 0.35, side: 1, known: 'Captain. Wide in the middle of the bat' },
  { name: 'Golu', kit: ours({ shirt: '#7fa8c9', skin: '#c08a5e', wear: 'shorts', pants: '#5a4a3a', tall: 0.7, number: '0' }), eye: 0.6, power: 0.8, pace: 6.9, risk: 0.3, side: -1, known: 'Nine years old. Runs like the milk is boiling' },
  { name: 'Imran', kit: ours({ shirt: '#5a7f9e', skin: '#cb9a72', wide: 1.12, number: '6' }), eye: 0.45, power: 1.14, pace: 5.3, risk: 0.9, side: -1, known: 'Hits it out of the postcode, or misses it' },
  { name: 'Simran', kit: ours({ shirt: '#6f97b5', skin: '#c99468', longHair: true, number: '3' }), eye: 0.6, power: 0.96, pace: 6.3, risk: 0.4, side: 1, known: 'Late cuts. Early for work' },
];

/** Imran has a team of his own to play for on some evenings. */
export const lineup = (against: string): readonly Player[] => LANE_NINE.filter(({ name }) => name !== (against === 'riders' ? 'Imran' : 'Simran'));
