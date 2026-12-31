import { ARC_IDS, ARCS, endingOf, isDone, planOf, type ArcId } from '../../../game/life/missions.ts';
import { DISTRICTS, districts, respectIn, tierIn, type District } from '../../../game/life/respect.ts';
import type { SimState } from '../../../game/types.ts';
import { bar, el, icon } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { caption, small } from './parts.ts';

function district(state: SimState, id: District): HTMLElement {
  const { name, tiers } = DISTRICTS[id];
  const [points, tier] = [Math.round(respectIn(state, id)), tierIn(state, id)];
  const next = tiers[tier] as typeof tiers[number] | undefined;
  return el('div', 'grid gap-1 rounded-xl bg-white/60 px-2.5 py-2 text-[11px] leading-snug',
    el('div', 'flex items-center gap-2', el('b', 'w-32 text-[13px]', name), bar(points / 100, '#e0a02c', 'h-2'), el('b', 'w-7 text-right text-[13px] tabular-nums', String(points))),
    ...tiers.slice(0, tier).map(({ gives }) => el('div', 'flex items-center gap-1.5', icon('respect', 'size-4'), gives)),
    next && el('div', 'text-ink/75', `At ${next.at}: ${next.gives}`));
}

function story(state: SimState, id: ArcId): HTMLElement {
  const { title, about, missions, endings } = ARCS[id];
  const ending = endingOf(state, id);
  const end = ending && endings[ending];
  return el('div', 'grid gap-1 rounded-xl bg-white/60 px-2.5 py-2 text-[11px] leading-snug',
    el('b', 'text-[13px]', end ? `${title}: ${end.title[0].toLowerCase()}${end.title.slice(1)}` : title),
    ...end ? end.lines.map(line => el('p', '', line)) : [
      el('p', 'text-ink/80', about),
      el('div', 'flex flex-wrap gap-1', ...missions.map(one => el('span', `rounded border-2 px-1.5 py-0.5 ${isDone(state, one) ? 'border-ink bg-amber/60 font-bold' : 'border-dashed border-ink/50'}`, isDone(state, one) ? planOf(one).title : 'Not yet')))]);
}

export function cityPage({ state }: AppContext): HTMLElement[] {
  return [
    caption('What they say about you'), ...districts.map(id => district(state, id)),
    small('News goes from one part of the city to the next by bicycle, in the morning. A boy who is eating cannot tell it.'),
    caption('Longer stories'), ...ARC_IDS.map(id => story(state, id)),
  ];
}
