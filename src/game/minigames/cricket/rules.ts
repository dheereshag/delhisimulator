/** What was agreed before the first ball, and will be denied after the last one. */
export const RULES = {
  tip: { name: 'One bounce, one hand', text: 'Caught in one hand after one bounce is out. Keep it on the ground, or hit it a long way.' },
  sixout: { name: 'Six and out', text: 'Over the wall is six runs, and you are out, and you fetch it. Save it for the last ball.' },
  window: { name: 'The window of 402', text: 'Break it and you are out, and ₹50 goes to Mrs Khanna. It is up on the left.' },
  drain: { name: 'Drain ball', text: 'Into the drain on the right is two runs, and a volunteer is found.' },
  trial: { name: 'First ball is a trial', text: 'A new batter cannot be out on his first ball. The runs count. Swing.' },
  lastman: { name: 'Last one bats alone', text: 'The fourth batter carries on without a partner, there and back, two runs at a time.' },
  dog: { name: 'The dog is a boundary', text: 'If Third Man touches the ball it is four. He cannot be bribed. People have tried.' },
  owner: { name: 'Whoever owns the bat', text: 'The opener has to be got out twice. It is his bat.' },
  leg: { name: 'Nothing to the left', text: 'A wedding tent is going up there. Runs only count straight and to the right.' },
  baby: { name: 'The baby is asleep', text: 'No fast bowling and no shouting. First floor, light sleeper.' },
  dots: { name: 'Three dots and out', text: 'Three balls in a row without a run and you are out. There is a queue.' },
  alive: { name: 'The wall is alive', text: 'No fours. The ball comes back off the wall, and it can be caught off it too.' },
} as const;

export type RuleId = keyof typeof RULES;
export const RULE_IDS = Object.keys(RULES) as RuleId[];
export type Agreed = ReadonlySet<RuleId>;

/** Rules that would make each other pointless. */
const CLASHES: readonly (readonly [RuleId, RuleId])[] = [['window', 'sixout'], ['dots', 'trial'], ['lastman', 'owner'], ['leg', 'drain'], ['alive', 'tip']];

export function clashes(a: RuleId, b: RuleId): boolean {
  return a === b || CLASHES.some(([one, other]) => (one === a && other === b) || (one === b && other === a));
}

/** Picks rules that go with what is agreed already. `roll` gives numbers from 0 to 1. */
export function propose(agreed: readonly RuleId[], count: number, roll: () => number): RuleId[] {
  const pool = RULE_IDS.filter(id => !agreed.some(other => clashes(id, other)));
  const chosen: RuleId[] = [];
  while (chosen.length < count && pool.length) chosen.push(...pool.splice(Math.floor(roll() * pool.length), 1));
  return chosen;
}

/** The three rules of a match: his own vote, the other captain's, and whatever the balconies shout. */
export function settle(mine: RuleId, theirs: readonly RuleId[], roll: () => number): RuleId[] {
  const fair = theirs.filter(id => !clashes(id, mine));
  const second = fair[Math.floor(roll() * fair.length)] ?? propose([mine], 1, roll)[0];
  return [mine, second, ...propose([mine, second], 1, roll)];
}
