import type { RushEvent, Service } from './service.ts';
import { TRAY } from './tray.ts';

interface Rule {
  /** What Raghu says before the first glass, and what stands over the counter after that. */
  says: string;
  short: string;
  goal: number;
  /** How far he has got after this event, given how far he was. */
  read: (had: number, event: RushEvent, service: Service) => number;
}

const count = (had: number, yes: boolean): number => had + Number(yes);

/** Something to try besides getting through it. A different one every time. */
export const DARES = {
  rim: { says: 'Catch the pan at the very rim three times', short: 'Caught at the rim', goal: 3, read: (had, event) => count(had, event.type === 'lift' && event.how === 'rim') },
  row: { says: 'Serve twelve in a row without a mistake', short: 'Twelve in a row', goal: 12, read: (had, event, { combo }) => event.type === 'served' ? Math.max(had, combo) : had },
  sweep: { says: 'Let three coins gather, then sweep them all at once', short: 'Coins at once', goal: 3, read: (had, event) => event.type === 'swept' ? Math.max(had, event.coins.length) : had },
  perfect: { says: 'Ten perfect pours, right on the red line', short: 'Perfect pours', goal: 10, read: (had, event) => count(had, event.type === 'poured' && event.how === 'perfect') },
  tray: { says: 'Fill the office tray without a drop beside it', short: 'Dry tray', goal: TRAY, read: (had, event) => event.type === 'dribble' ? 0 : count(had, event.type === 'filled') },
  smile: { says: 'Serve twelve people while they still smile', short: 'Served smiling', goal: 12, read: (had, event) => count(had, event.type === 'served' && event.guest.mood === 'happy') },
  nobody: { says: 'Nobody leaves without chai', short: 'Nobody leaves', goal: 1, read: (had, event, { missed, served }) => count(had, event.type === 'end' && !missed && served >= 12) },
} as const satisfies Record<string, Rule>;
export type DareId = keyof typeof DARES;

const IDS = Object.keys(DARES) as DareId[];
export const dareFor = (rushes: number): DareId => IDS[rushes % IDS.length];
/** Points for it, and what the crowd puts on the counter. */
export const PRIZE = { points: 100, tip: 20 } as const;

export class Dare {
  readonly rule: Rule;
  done = 0;

  constructor(id: DareId) {
    this.rule = DARES[id];
  }

  get won(): boolean {
    return this.done >= this.rule.goal;
  }

  /** True once, when these events have just brought him there. */
  watch(events: readonly RushEvent[], service: Service): boolean {
    if (this.won) return false;
    for (const event of events) this.done = Math.min(this.rule.goal, this.rule.read(this.done, event, service));
    return this.won;
  }

  get tally(): string {
    return this.won ? 'Done' : this.rule.goal > 1 ? `${this.done} of ${this.rule.goal}` : 'So far';
  }
}
