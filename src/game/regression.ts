import { companyFor, type CompanyId } from './companies.ts';
import type { Menu, SimState } from './types.ts';

interface Report {
  rule: string;
  code: string;
  inputs: number[][];
  actual: (events: number[]) => number;
  expected: (events: number[]) => number;
}

const reports: Record<CompanyId, Report> = {
  base: {
    rule: 'Count shifts including midnight starts',
    code: 'starts.filter(Boolean).length',
    inputs: [[9, 14], [0, 9], []],
    actual: starts => starts.filter(Boolean).length,
    expected: starts => starts.length,
  },
  chai: {
    rule: 'Count paid orders once per ID',
    code: 'ids.length',
    inputs: [[12, 13], [], [7, 7]],
    actual: ids => ids.length,
    expected: ids => new Set(ids).size,
  },
  metro: {
    rule: 'Earliest train, minutes after midnight',
    code: 'times.sort()[0]',
    inputs: [[9, 15], [12, 21], [8, 7]],
    actual: times => [...times].sort()[0],
    expected: times => Math.min(...times),
  },
  sector: {
    rule: 'Trucks may carry up to 50 kg. Count overloads',
    code: 'weights.filter(w => w >= 50).length',
    inputs: [[49, 52], [50, 51], [80]],
    actual: weights => weights.filter(w => w >= 50).length,
    expected: weights => weights.filter(w => w > 50).length,
  },
  bharat: {
    rule: 'Return last job ID or −1 for an empty queue',
    code: 'queue.at(-1) || -1',
    inputs: [[0, 12], [], [18, 0]],
    actual: queue => queue.at(-1) || -1,
    expected: queue => queue.at(-1) ?? -1,
  },
};

export function regressionMenu(state: SimState): Menu {
  const report = reports[companyFor(state).id];
  return {
    title: report.rule + '. Find the failing input for ' + report.code + ' · 30 min',
    options: report.inputs.map((input, index) => ({
      id: String(index), label: JSON.stringify(input) + ' → expected ' + report.expected(input), icon: 'screen',
    })),
  };
}

export function reproduce(state: SimState, id: string): string | null {
  const report = reports[companyFor(state).id];
  const input = report.inputs[Number(id)];
  const actual = report.actual(input);
  const expected = report.expected(input);
  if (actual === expected) return null;
  return 'Bug reproduced! Got ' + actual + ', expected ' + expected + '.';
}
