import type { Kit } from '../../art/cricket/figure.ts';
import type { DeliveryId } from './delivery.ts';
import type { FieldId, FieldSkill } from './fielding.ts';
import type { Player } from './players.ts';
import type { RuleId } from './rules.ts';

/** What a side is known for. Bowling.next() does some of these, and the way they bowl and field the rest. */
export type Trick = 'moon' | 'appeal' | 'order' | 'syllabus' | 'tight' | 'beat' | 'swing' | 'plan';

export interface Attack {
  bowler: string;
  kit: Kit;
  /** Kinds and how often each comes up. */
  kinds: Partial<Record<DeliveryId, number>>;
  pace: number;
  /** 0 lands anywhere, 1 lands on a coin. */
  control: number;
}

export interface Side {
  id: string;
  name: string;
  /** Four letters for the scoreboard. */
  short: string;
  captain: string;
  trick: Trick;
  /** What to know before playing them, in the menu. */
  scout: string;
  batters: readonly [Player, Player, Player, Player];
  /** One for each over. */
  attack: readonly [Attack, Attack];
  field: FieldId;
  skill: FieldSkill;
  /** Rules their captain asks for, favourite first. */
  wants: readonly RuleId[];
  says: Record<'hello' | 'wicket' | 'six' | 'miss' | 'won' | 'lost', string>;
}

const kid = (kit: Partial<Kit>): Kit => ({ shirt: '#e8482f', pants: '#3a4a6a', wear: 'shorts', tall: 0.72, ...kit });
const uncle = (kit: Partial<Kit>): Kit => ({ shirt: '#f1ecdc', pants: '#6d6a62', vest: '#8a5a3a', wide: 1.2, moustache: true, hair: '#8d8a88', ...kit });
const rider = (kit: Partial<Kit>): Kit => ({ shirt: '#ff7a2a', pants: '#26303f', trim: '#ffffff', ...kit });
const student = (kit: Partial<Kit>): Kit => ({ shirt: '#3f9a7a', pants: '#2f3a4a', trim: '#ffffff', glasses: true, ...kit });
const officer = (kit: Partial<Kit>): Kit => ({ shirt: '#c2a878', pants: '#8a7448', trim: '#7a2f2a', cap: '#6b4a2a', ...kit });
const band = (kit: Partial<Kit>): Kit => ({ shirt: '#c4283a', pants: '#f3ede0', trim: '#f2c14a', ...kit });
const club = (kit: Partial<Kit>): Kit => ({ shirt: '#f7f4ea', pants: '#efeadb', trim: '#2f5a8a', cap: '#2f5a8a', ...kit });
const nine = (kit: Partial<Kit>): Kit => ({ shirt: '#2b2733', pants: '#2b2733', trim: '#f2c14a', ...kit });

/** Lowest first. Beating one opens the next. */
export const SIDES: readonly Side[] = [
  {
    id: 'blockc', name: 'Block C Under-Twelves', short: 'BLKC', captain: 'Chintu', trick: 'moon', field: 'spread', skill: { legs: 0.25, hands: 0, arm: 0 },
    scout: 'Five children and one bat, which is theirs. Beware of the moon ball.',
    batters: [
      { name: 'Chintu', kit: kid({ cap: '#26303f', number: '1' }), eye: 0.16, power: 0.53, pace: 6.2, risk: 0.5, side: -1, known: 'Owns the bat. Mentions it' },
      { name: 'Meher', kit: kid({ longHair: true, skin: '#c99468' }), eye: 0.28, power: 0.51, pace: 6.5, risk: 0.2, side: 1, known: 'The only one who practises' },
      { name: 'Bunty', kit: kid({ wide: 1.25, skin: '#a8734c' }), eye: 0.04, power: 0.69, pace: 4.8, risk: 1, side: -1, known: 'Closes his eyes. It has worked before' },
      { name: 'Little Bunty', kit: kid({ tall: 0.6 }), eye: 0.02, power: 0.44, pace: 5.6, risk: 0.3, side: 0, known: 'Four years old. Was promised a turn' },
    ],
    attack: [
      { bowler: 'Meher', kit: kid({ longHair: true, skin: '#c99468' }), kinds: { slower: 3, pace: 1 }, pace: 0.78, control: 0.45 },
      { bowler: 'Chintu', kit: kid({ cap: '#26303f', number: '1' }), kinds: { slower: 2, offbreak: 1 }, pace: 0.8, control: 0.3 },
    ],
    wants: ['owner', 'trial', 'dog'],
    says: {
      hello: 'It is my bat. I am only telling you.', wicket: 'Out! Out! Even my mother saw it!', six: 'You go and get it. We are not allowed on the road.',
      miss: 'My sister hits that one.', won: 'We will not tell anybody. We will tell everybody.', lost: 'We have school tomorrow anyway.',
    },
  },
  {
    id: 'uncles', name: 'Residents’ Welfare Uncles', short: 'UNCL', captain: 'Mr Secretary', trick: 'appeal', field: 'ring', skill: { legs: 0.05, hands: 0.55, arm: 0.35 },
    scout: 'Slow, patient, spinning. They appeal for everything, in writing if needed.',
    batters: [
      { name: 'Mr Secretary', kit: uncle({ monkeyCap: '#7a2f3a' }), eye: 0.53, power: 0.88, pace: 4.3, risk: 0.15, side: 1, known: 'Block, block, block. Like his emails' },
      { name: 'Colonel uncle', kit: uncle({ vest: '#4a5a3a', cap: '#4a5a3a', tall: 1.04, wide: 1.05 }), eye: 0.58, power: 0.97, pace: 4.6, risk: 0.35, side: 0, known: 'Straight bat, straight talk' },
      { name: 'Doctor uncle', kit: uncle({ vest: '#8c93a5', glasses: true, moustache: false }), eye: 0.45, power: 0.92, pace: 4.2, risk: 0.5, side: -1, known: 'Told not to run. By himself' },
      { name: 'Verma uncle', kit: uncle({ vest: '#a5622f', turban: '#2f5a8a', beard: '#c9c4bc' }), eye: 0.43, power: 1.1, pace: 4, risk: 0.8, side: 1, known: 'Hit one into the water tank in 1994' },
    ],
    attack: [
      { bowler: 'Mr Secretary', kit: uncle({ monkeyCap: '#7a2f3a' }), kinds: { offbreak: 3, slower: 1 }, pace: 0.9, control: 0.75 },
      { bowler: 'Verma uncle', kit: uncle({ vest: '#a5622f', turban: '#2f5a8a', beard: '#c9c4bc' }), kinds: { legbreak: 3, offbreak: 1 }, pace: 0.88, control: 0.6 },
    ],
    wants: ['baby', 'dots', 'tip'],
    says: {
      hello: 'We will play by the rules. I have brought them. Nineteen pages.', wicket: 'Kindly proceed to the string bed.', six: 'That will be raised at the next meeting.',
      miss: 'Patience, young man.', won: 'Minutes of the match will be circulated.', lost: 'Under protest. Good evening.',
    },
  },
  {
    id: 'riders', name: 'Zaldi Riders', short: 'ZLDI', captain: 'Imran', trick: 'order', field: 'offside', skill: { legs: 0.42, hands: 0.1, arm: 0.3 },
    scout: 'Fast and full, at your toes. Somebody always has to leave for an order.',
    batters: [
      { name: 'Jyoti', kit: rider({ longHair: true, skin: '#a8734c', number: '4' }), eye: 0.34, power: 0.81, pace: 6.6, risk: 0.4, side: 1, known: 'Thirty-one orders today. Still running' },
      { name: 'Imran', kit: rider({ skin: '#cb9a72', wide: 1.12, number: '6' }), eye: 0.28, power: 0.97, pace: 5.6, risk: 0.85, side: -1, known: 'He told you he bats for them on Tuesdays' },
      { name: 'Farhan', kit: rider({ helmet: '#e8482f', number: '8' }), eye: 0.24, power: 0.84, pace: 6.4, risk: 0.6, side: 0, known: 'Has not taken the helmet off since March' },
      { name: 'Deepak', kit: rider({ cap: '#26303f' }), eye: 0.24, power: 0.88, pace: 6.4, risk: 0.7, side: -1, known: 'Double parked' },
    ],
    attack: [
      { bowler: 'Jyoti', kit: rider({ longHair: true, skin: '#a8734c', number: '4' }), kinds: { pace: 3, slower: 1 }, pace: 0.92, control: 0.62 },
      { bowler: 'Farhan', kit: rider({ helmet: '#e8482f', number: '8' }), kinds: { pace: 4, inswing: 1 }, pace: 1, control: 0.6 },
    ],
    wants: ['trial', 'lastman', 'alive'],
    says: {
      hello: 'Quickly, please. I have a biryani on the scooter.', wicket: 'Delivered.', six: 'Out of our delivery area.',
      miss: 'Your order is around the corner.', won: 'Five stars, if you can spare them.', lost: 'Running late. We were running late.',
    },
  },
  {
    id: 'toppers', name: 'Toppers Coaching Centre', short: 'TOPR', captain: 'Tanmay', trick: 'syllabus', field: 'spread', skill: { legs: 0.43, hands: 0.37, arm: 0.35 },
    scout: 'Three of the same ball, then something that was never taught.',
    batters: [
      { name: 'Tanmay', kit: student({ number: '1' }), eye: 0.5, power: 0.84, pace: 5.8, risk: 0.4, side: 1, known: 'Has solved the last ten years of your bowling' },
      { name: 'Ananya', kit: student({ longHair: true, skin: '#c08a5e', glasses: false }), eye: 0.52, power: 0.84, pace: 6, risk: 0.45, side: -1, known: 'Shows her working' },
      { name: 'Bharat', kit: student({ wide: 1.15, skin: '#8f5f3f' }), eye: 0.38, power: 0.94, pace: 5.4, risk: 0.6, side: 0, known: 'Mechanical. The subject and the batting' },
      { name: 'Irfan', kit: student({ glasses: false, cap: '#2f3a4a' }), eye: 0.32, power: 0.81, pace: 6.2, risk: 0.5, side: 1, known: 'Here for the samosas' },
    ],
    attack: [
      { bowler: 'Tanmay', kit: student({ number: '1' }), kinds: { pace: 1, offbreak: 1, outswing: 1 }, pace: 0.96, control: 0.84 },
      { bowler: 'Ananya', kit: student({ longHair: true, skin: '#c08a5e', glasses: false }), kinds: { legbreak: 1, slower: 1, inswing: 1 }, pace: 0.94, control: 0.78 },
    ],
    wants: ['dots', 'leg', 'tip'],
    says: {
      hello: 'We have a class at seven. So have you, by the look of it.', wicket: 'This was covered in chapter two.', six: 'Sir, that is out of syllabus.',
      miss: 'Common mistake. Many people make it.', won: 'Notes will be available at the photocopy shop.', lost: 'We will call it a mock test.',
    },
  },
  {
    id: 'police', name: 'Sector 18 Police Post', short: 'POST', captain: 'Constable Sukhbir', trick: 'tight', field: 'ring', skill: { legs: 0.3, hands: 0.43, arm: 0.7 },
    scout: 'Nothing gets past them. Think twice about the second run.',
    batters: [
      { name: 'Constable Rekha', kit: officer({ longHair: true, skin: '#a8734c' }), eye: 0.5, power: 0.9, pace: 6, risk: 0.3, side: 1, known: 'Has eyes on everything' },
      { name: 'Constable Sukhbir', kit: officer({ turban: '#6b4a2a', cap: undefined, beard: '#2a2220', tall: 1.06 }), eye: 0.48, power: 1.01, pace: 5.2, risk: 0.55, side: -1, known: 'The long bat of the law' },
      { name: 'Inspector Nair', kit: officer({ moustache: true, wide: 1.15 }), eye: 0.48, power: 0.95, pace: 4.8, risk: 0.4, side: 0, known: 'Will not be hurried' },
      { name: 'Constable Bittu', kit: officer({ moustache: true, tall: 0.95 }), eye: 0.38, power: 0.9, pace: 6, risk: 0.6, side: 1, known: 'Directed traffic for nine hours. Wants to hit something' },
    ],
    attack: [
      { bowler: 'Constable Rekha', kit: officer({ longHair: true, skin: '#a8734c' }), kinds: { pace: 3, outswing: 2 }, pace: 0.95, control: 0.86 },
      { bowler: 'Inspector Nair', kit: officer({ moustache: true, wide: 1.15 }), kinds: { slower: 2, pace: 2, offbreak: 1 }, pace: 0.95, control: 0.88 },
    ],
    wants: ['window', 'dots', 'alive'],
    says: {
      hello: 'Off duty. Mostly.', wicket: 'You have the right to remain on the bench.', six: 'We will need a description of the ball.',
      miss: 'Step back into the crease, please.', won: 'Move along. Nothing to see here.', lost: 'You are free to go.',
    },
  },
  {
    id: 'band', name: 'Shyam Wedding Band', short: 'BAND', captain: 'Master Shyam', trick: 'beat', field: 'spread', skill: { legs: 0.48, hands: 0.53, arm: 0.48 },
    scout: 'They run in to the drum. When a beat goes missing, so does the pace.',
    batters: [
      { name: 'Master Shyam', kit: band({ turban: '#f2c14a', moustache: true }), eye: 0.53, power: 0.88, pace: 5.4, risk: 0.45, side: 0, known: 'Three hundred weddings, never late on the beat' },
      { name: 'Trumpet Tony', kit: band({ cap: '#c4283a', skin: '#8f5f3f' }), eye: 0.45, power: 0.98, pace: 5.6, risk: 0.8, side: -1, known: 'All lungs' },
      { name: 'Clarinet Kamal', kit: band({ cap: '#c4283a', tall: 1.08, wide: 0.9 }), eye: 0.55, power: 0.83, pace: 6, risk: 0.3, side: 1, known: 'Plays everything late, and right' },
      { name: 'Big Drum Bala', kit: band({ cap: '#c4283a', wide: 1.4 }), eye: 0.35, power: 1.05, pace: 4.4, risk: 0.95, side: 0, known: 'Hits things for a living' },
    ],
    attack: [
      { bowler: 'Clarinet Kamal', kit: band({ cap: '#c4283a', tall: 1.08, wide: 0.9 }), kinds: { pace: 3, inswing: 1 }, pace: 1.02, control: 0.8 },
      { bowler: 'Master Shyam', kit: band({ turban: '#f2c14a', moustache: true }), kinds: { pace: 2, legbreak: 1, outswing: 1 }, pace: 1, control: 0.85 },
    ],
    wants: ['leg', 'lastman', 'drain'],
    says: {
      hello: 'Four-four time. Do try to keep up.', wicket: 'And that is the last dance.', six: 'Lovely. Can you do that again at a reception?',
      miss: 'Off beat.', won: 'Play them off, boys.', lost: 'No charge. You gave us a good song.',
    },
  },
  {
    id: 'gymkhana', name: 'Ridge View Club', short: 'RIDG', captain: 'Mr D’Cruz', trick: 'swing', field: 'offside', skill: { legs: 0.55, hands: 0.7, arm: 0.6 },
    scout: 'A real club in real whites. The ball bends. They brought their own tea.',
    batters: [
      { name: 'Mr D’Cruz', kit: club({ moustache: true }), eye: 0.63, power: 0.9, pace: 5.6, risk: 0.35, side: 1, known: 'Learned on grass. Is being brave about it' },
      { name: 'Zoya', kit: club({ longHair: true, skin: '#c99468' }), eye: 0.65, power: 0.92, pace: 6.4, risk: 0.45, side: -1, known: 'State trials, twice' },
      { name: 'Kartik', kit: club({ skin: '#8f5f3f', tall: 1.05 }), eye: 0.55, power: 1.02, pace: 5.8, risk: 0.7, side: 0, known: 'Leaves nothing outside off' },
      { name: 'The twelfth man', kit: club({ glasses: true }), eye: 0.47, power: 0.88, pace: 6, risk: 0.5, side: 1, known: 'Usually brings the drinks. Today is his day' },
    ],
    attack: [
      { bowler: 'Zoya', kit: club({ longHair: true, skin: '#c99468' }), kinds: { outswing: 3, inswing: 2, pace: 1 }, pace: 1.06, control: 0.9 },
      { bowler: 'Kartik', kit: club({ skin: '#8f5f3f', tall: 1.05 }), kinds: { pace: 2, inswing: 2, slower: 1 }, pace: 1.1, control: 0.85 },
    ],
    wants: ['tip', 'drain', 'dog'],
    says: {
      hello: 'What a charming ground. Is that a drain?', wicket: 'Bad luck. Well bowled, us.', six: 'Oh, good shot. Whose window is that?',
      miss: 'Swinging a bit, is it not?', won: 'You must come for tea. There are forms.', lost: 'Splendid. Same time next year, and do bring the dog.',
    },
  },
  {
    id: 'sector9', name: 'Sector 9', short: 'SEC9', captain: 'Lucky', trick: 'plan', field: 'deep', skill: { legs: 0.7, hands: 0.76, arm: 0.75 },
    scout: 'Never beaten. They remember where you hit the last one, and put somebody there.',
    batters: [
      { name: 'Pinky', kit: nine({ longHair: true, skin: '#b97f56' }), eye: 0.67, power: 0.92, pace: 6.6, risk: 0.35, side: 1, known: 'Has never been bowled. Ask her' },
      { name: 'Lucky', kit: nine({ skin: '#a8734c', beard: '#1f1a18', glasses: true, number: '9' }), eye: 0.69, power: 1.03, pace: 5.8, risk: 0.6, side: -1, known: 'Forty-one matches. Forty-one wins' },
      { name: 'Gagan', kit: nine({ turban: '#f2c14a', beard: '#2a2220', tall: 1.08 }), eye: 0.61, power: 1.09, pace: 5.4, risk: 0.75, side: 0, known: 'The dent in the water tower is his' },
      { name: 'Silent Sam', kit: nine({ cap: '#2b2733', skin: '#8f5f3f' }), eye: 0.69, power: 0.98, pace: 6.2, risk: 0.5, side: 1, known: 'Nobody knows. He just hits it' },
    ],
    attack: [
      { bowler: 'Gagan', kit: nine({ turban: '#f2c14a', beard: '#2a2220', tall: 1.08 }), kinds: { pace: 3, outswing: 2, inswing: 1 }, pace: 1.14, control: 0.92 },
      { bowler: 'Lucky', kit: nine({ skin: '#a8734c', beard: '#1f1a18', glasses: true, number: '9' }), kinds: { pace: 2, slower: 2, legbreak: 2, inswing: 1 }, pace: 1.1, control: 0.94 },
    ],
    wants: ['sixout', 'dots', 'alive'],
    says: {
      hello: 'We have a shelf for the cup. It has a light in it.', wicket: 'Next.', six: 'Hm. Remember that one. Somebody write it down.',
      miss: 'We watched you on Tuesday.', won: 'Forty-two. Good game. I mean it.', lost: 'So that is what it feels like. Keep the shelf. Take the light too.',
    },
  },
];

export const TOP = SIDES.length - 1;
export const sideAt = (tier: number): Side => SIDES[Math.max(0, Math.min(TOP, tier))];
