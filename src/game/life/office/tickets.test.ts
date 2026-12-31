import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPANY_IDS } from '../../companies.ts';
import { grade, makeTicket, queueFor, TICKET_KINDS, TICKETS, type TicketKind, type TicketOf } from './tickets.ts';
import { PATCHES, passes, rosterFaults, type RosterTicket } from './tickets/figures.ts';
import { placeOf, typos } from './tickets/paper.ts';

/** Forty of a kind over every level. */
function some<K extends TicketKind>(kind: K): TicketOf<K>[] {
  return Array.from({ length: 40 }, (_, i) => makeTicket(kind, i * 37 + 5, i % 6) as TicketOf<K>);
}

test('there are enough kinds, all described, and the same seed makes the same ticket', () => {
  assert.ok(TICKET_KINDS.length >= 12);
  for (const kind of TICKET_KINDS) {
    assert.ok(TICKETS[kind].par >= 15 && TICKETS[kind].par <= 40);
    assert.deepEqual(makeTicket(kind, 99, 2), makeTicket(kind, 99, 2));
    assert.notDeepEqual(makeTicket(kind, 99, 2), makeTicket(kind, 104, 2));
  }
});

test('every company gets five different tickets a day, in its own mixture', () => {
  for (const id of COMPANY_IDS) {
    const kinds = new Set<TicketKind>();
    for (let day = 1; day < 20; day++) {
      const queue = queueFor(id, day);
      assert.equal(new Set(queue).size, 5);
      queue.forEach((kind) => kinds.add(kind));
    }
    assert.ok(kinds.size >= 7, id);
  }
});

test('exactly one row of the sheet lies, and only one repair is right', () => {
  for (const { rows, broken, fixes, right } of some('formula')) {
    assert.deepEqual(rows.flatMap(({ count, price, value }, i) => value === count * price ? [] : [i]), [broken]);
    assert.equal(new Set(fixes).size, 3);
    assert.equal(fixes[right], `=B${broken + 2}*C${broken + 2}`);
  }
});

test('one line of code passes both tests', () => {
  for (const ticket of some('code')) assert.equal(ticket.choices.filter((id) => passes(ticket, id)).length, 1, ticket.name);
  assert.equal(PATCHES['ceil(a / b)'](9, 8), 2);
});

/** Tries every week there is. */
function solvable(ticket: RosterTicket): boolean {
  const { days, people, need, most } = ticket;
  const plan = people.map(() => days.map(() => false));
  const fill = (day: number): boolean => {
    if (day === days.length) return !rosterFaults(ticket, plan).length;
    for (let mask = 0; mask < 1 << people.length; mask++) {
      const there = people.map((_, p) => !!(mask & 1 << p));
      if (there.filter(Boolean).length !== need || there.some((yes, p) => yes && people[p].off === day)) continue;
      people.forEach((_, p) => { plan[p][day] = there[p]; });
      if (plan.every((week) => week.slice(0, day + 1).filter(Boolean).length <= most) && fill(day + 1)) return true;
      people.forEach((_, p) => { plan[p][day] = false; });
    }
    return false;
  };
  return fill(0);
}

test('every rota can be filled', () => {
  for (const ticket of some('roster')) assert.ok(solvable(ticket), JSON.stringify(ticket.people));
});

test('the calendar has a gap, and the bills have exactly one stranger', () => {
  for (const { starts, people, length } of some('slot')) {
    assert.equal(starts.length, 1);
    assert.ok(people.every(({ busy }) => busy.slice(starts[0], starts[0] + length).every((taken) => !taken)));
  }
  for (const { orders, invoices } of some('invoice')) {
    assert.equal(invoices.filter(({ order }) => order === null).length, 1);
    for (const { client, amount, order } of invoices) {
      assert.equal(orders.filter((one) => one.client === client && one.amount === amount).length, order === null ? 0 : 1);
    }
  }
});

test('claims break at most one rule, and the card decides', () => {
  for (const { claims, limit } of some('stamp')) {
    assert.ok(claims.some(({ ok }) => ok) && claims.some(({ ok }) => !ok));
    for (const { ok, amount, receipt } of claims) if (ok) assert.ok(amount <= limit && receipt);
  }
});

test('paper: secrets are marked, folders have one place, typing is measured kindly', () => {
  for (const { words } of some('redact')) {
    assert.ok(words.filter(({ secret }) => secret).length >= 3);
    assert.ok(words.every(({ text }) => !text.includes('*')));
  }
  for (const { drawer, folders } of some('filing')) assert.deepEqual([...drawer].sort(), drawer, folders.join());
  assert.equal(placeOf(['Bluebird', 'Delta'], 'City'), 1);
  assert.equal(typos('The lift', 'The lift'), 0);
  assert.equal(typos('The lift', 'Teh lft'), 3);
});

test('mails, parcels, cables and letters always have an answer', () => {
  for (const { mails } of some('triage')) assert.equal(new Set(mails.map(({ tray }) => tray)).size, 3);
  for (const { parcels, names } of some('sort')) assert.ok(parcels.length >= 8 && parcels.every(({ chute }) => names[chute]));
  for (const { rounds, things } of some('cable')) for (const { ends, asked } of rounds) assert.ok(ends.length === things.length && asked < ends.length);
  for (const { parts } of some('apology')) for (const { options, right } of parts) assert.ok(new Set(options).size === 3 && options[right]);
  for (const { rounds } of some('chart')) for (const { options, right } of rounds) assert.ok(options.includes(right));
});

test('a mistake costs the shine, three cost half', () => {
  assert.equal(grade('memo', 0, 20), 'clean');
  assert.equal(grade('memo', 0, 200), 'fine');
  assert.equal(grade('memo', 2, 20), 'fine');
  assert.equal(grade('memo', 3, 20), 'rough');
});
