import { doneToday } from '../../../life/outings/days.ts';
import { owns } from '../../../life/outings/wares.ts';
import { Deer } from '../ambient.ts';
import type { Host } from '../host.ts';
import { localPerson } from './everywhere.ts';

const between = (hour: number, from: number, to: number): boolean => hour >= from && hour < to;

function boats(host: Host): void {
  const man = host.voice('The boatman', 408, 210);
  host.spot('jetty', () => between(host.hour, 9, 18.25) ? 'Row out on the lake · ₹50 · 30 min' : null, { x: 380, y: 210 }, () => {
    if (!host.canPay(50)) return host.world.speak('Fifty rupees for the boat. I have been looking at the lake for nothing, and it was also good.');
    host.spend(50);
    host.play('row', { minutes: 30, most: quality => ({ fun: 12 + Math.round(quality * 18), energy: -8, hp: 4, xp: { fitness: 14 + Math.round(quality * 18) } }) }, (quality) => {
      host.world.audio.cue('splash', { volume: 0.1 });
      host.world.shout(quality > 0.75 ? 'You came back dry! Who taught you? Nobody? Then he did it well.' : quality > 0.4 ? 'Left, right, left, duck. That is how everybody does it.' : 'You have rowed very hard. The lake has hardly noticed.', man.at, man.name, 4400);
    });
  }, 30);
}

function easels(host: Host): void {
  const paper = 30;
  const teacher = host.voice('Farida, who paints', 756, 232);
  const said = (quality: number): string => quality > 0.75 ? 'That is the fort. That is also a man who has looked at a fort. Both are in it.' : quality > 0.4 ? 'It leans. The fort leans as well. You are only a little ahead of it.' : 'It is very free. Next time, look at the lake. Then at the paper. In this order.';
  host.spot('easel', () => between(host.hour, 8, 18.5) ? `A free easel · ₹${paper} · 20 min` : null, { x: 764, y: 228 }, () => {
    if (!host.canPay(paper)) return host.world.speak('Thirty rupees for the paper. I shall draw it in my head. In my head it is excellent.');
    host.spend(paper);
    host.play('sketch', { minutes: 20, most: quality => ({ fun: 10 + Math.round(quality * 18), xp: { smarts: 8, charm: 8 + Math.round(quality * 16) } }) }, (quality) => {
      host.world.shout(said(quality), teacher.at, teacher.name, 4600);
      if (!owns(host.state, 'hauzkhas')) host.world.scene.time.delayedCall(4700, () => host.souvenir());
    });
  }, 26);
}

function ruin(host: Host): void {
  const walk = { id: 'ruin', minutes: 20, effects: { fun: 12, energy: -4, xp: { smarts: 14 } } };
  const lines = ['It was a college. Six hundred years ago somebody sat at this window, looked at the lake, and did not learn a word.', 'On the wall it says SANJAY + POOJA. Under it, older: some prince and somebody else. The stone is the same. The handwriting has not improved.', 'The stairs go up, turn round, and stop. There used to be a floor there. Now there is a kite.'];
  host.spot('ruin', () => between(host.hour, 7, 18.75) ? host.label('Up into the fort', walk) : null, { x: 676, y: 192 }, () => host.deed(walk, lines[host.state.day % lines.length]), 30);
}

/** Wants nothing, asks nothing, is a deer. */
function deer(host: Host): void {
  const herd = host.site.living(Deer);
  const meet = { id: 'deer', minutes: 5, effects: { fun: 16, hp: 2 } };
  host.site.follow('trips-deer', () => herd?.close && !doneToday(host.state, 'deer') ? 'Hold out an empty hand' : null, () => {
    host.deed(meet, 'It smelled my hand, all of it, very thoroughly. Then it breathed out. I have been approved.');
    host.secret('deer', 'Approved', 'A deer at the lake fort came to you, because you stood still.', { fun: 10, xp: { charm: 15 } });
  });
}

/** Something green, and behind it something eight hundred years cooler. */
function stepWell(host: Host): void {
  const rest = { id: 'well', minutes: 25, effects: { fun: 12, energy: 8, hp: 5 } };
  host.spot('well', () => host.knows('well') ? host.label('Down to the water', rest) : 'It is cooler here. Why is it cooler here?', { x: 984, y: 240 }, () => {
    if (host.knows('well')) return host.deed(rest, 'Seventy-one steps down it is still the year in which they built it. My phone says no service. For once it means it kindly.');
    host.teller.tell([
      { '*': 'I push the branches aside. There is a step. Below it there is another one. They go down, and down, and at the bottom the sky is lying on its back.' },
      { me: 'It is not on the map.' },
      { '*': 'Somebody has left a broom here, and a mat, and a small brass cup, upside down, to dry. So somebody knows.' },
      { me: 'All right. Then I am the second one.' },
    ], host.voice('Nobody', 984, 236), () => host.deed(rest, '', () => host.secret('well', 'Seventy-one steps', 'There is a step well behind the bushes at the lake fort.', { fun: 18, xp: { smarts: 20 } })));
  }, 24);
}

export function lakeFort(host: Host): void {
  localPerson(host, 'arun', 'arun', { x: 694, y: 226 });
  for (const add of [boats, easels, ruin, deer, stepWell]) add(host);
  const cook = host.voice('The yam lady', 610, 214);
  host.spot('yam', () => between(host.hour, 11, 21) ? 'Roast yam and guava' : null, { x: 610, y: 230 }, () => host.eat('yam', 'Hot from below, sour from above. It is the whole weather in one leaf.', cook), 24);
}
