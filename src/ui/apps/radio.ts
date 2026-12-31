import { STATIONS, type StationId } from '../../game/music/stations.ts';
import { button, el, heading, row } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';

function volume({ state, run }: AppContext): HTMLElement {
  const slider = el('input', 'w-full accent-[#c8502f]');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1';
  slider.step = '0.05';
  slider.value = String(state.life.radio.volume);
  slider.setAttribute('aria-label', 'Music volume');
  slider.addEventListener('change', () => run('radio:volume', slider.value));
  return slider;
}

function station(id: StationId, { state, run }: AppContext): HTMLElement {
  const { name, frequency, blurb } = STATIONS[id];
  const on = state.life.radio.station === id;
  const line = row('radio', name, blurb,
    button(on ? 'Stop' : 'Play', () => run('radio:tune', on ? undefined : id), { primary: on }));
  line.title = `${frequency} FM`;
  return line;
}

export const radioApp: PhoneApp = {
  id: 'radio',
  name: 'Radio',
  icon: 'radio',
  color: '#c8502f',
  render: (context) => el('div', 'grid gap-1.5 p-2.5',
    ...(Object.keys(STATIONS) as StationId[]).map(id => station(id, context)),
    context.state.life.radio.station && button('Next song', () => context.run('radio:skip')),
    heading('Volume'), volume(context),
    el('p', 'text-[11px] text-ink/70', 'R changes the station on the street. All songs are made up as they go.')),
};
