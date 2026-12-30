import { CHUTES, TRAYS, type CableTicket, type Chute, type SortTicket, type TriageTicket } from '../../../game/life/office/tickets/hands.ts';
import { el } from '../../dom.ts';
import { digit, type Launch } from './program.ts';

const press = (className: string, onClick: () => void, ...children: Parameters<typeof el>[2][]): HTMLButtonElement => {
  const button = el('button', className, ...children);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
};

/** Calls back about sixty times a second with the seconds that went by, until told to stop. */
function run(tick: (dt: number) => void): () => void {
  let last = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    frame = requestAnimationFrame(step);
    tick(Math.min(0.1, (now - last) / 1000));
    last = now;
  });
  return () => cancelAnimationFrame(frame);
}

// --- BeltView ---

const ARROWS: Record<Chute, string> = { left: '←', up: '↑', right: '→' };
const KEYS: Record<string, Chute> = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right' };

/** A camera above the belt. Parcels come whether he is ready or not. */
export const sort: Launch<SortTicket> = ({ names, parcels, pace }, machine) => {
  let at = 0;
  let time = 0;
  const parcel = el('div', 'pc-parcel', parcels[0].label);
  const belt = el('div', 'pc-belt', parcel);
  const left = el('small', '', `${parcels.length} parcels`);
  const next = (): void => {
    time = 0;
    if (++at === parcels.length) return machine.done();
    parcel.textContent = parcels[at].label;
    left.textContent = `${parcels.length - at} to go`;
  };
  const send = (chute: Chute): void => {
    if (at >= parcels.length) return;
    const { label, chute: right } = parcels[at];
    if (chute !== right) machine.mistake(`${label} went to ${names[chute].toLowerCase()}. It will write from there`);
    next();
  };
  const stop = run((dt) => {
    if (at >= parcels.length) return;
    time += dt;
    parcel.style.left = `${Math.min(100, 100 * time / pace)}%`;
    belt.style.backgroundPositionX = `${(performance.now() / 18) % 40}px`;
    if (time < pace) return;
    machine.mistake(`${parcels[at].label} fell off the end`);
    next();
  });
  return {
    body: el('div', 'pc-warehouse', belt, left, el('div', 'pc-chutes', ...CHUTES.map((chute) => press('pc-chute', () => send(chute), el('b', '', ARROWS[chute]), names[chute])))),
    key: ({ key }) => {
      if (KEYS[key]) send(KEYS[key]);
      return !!KEYS[key];
    },
    stop,
  };
};

// --- PostMaster, reading ---

/** An inbox that has been alone since Friday. */
export const triage: Launch<TriageTicket> = ({ mails, seconds }, machine) => {
  let at = 0;
  let time = seconds;
  const fuse = el('div', 'pc-fuse', el('i'));
  const list = el('ol', 'pc-inbox', ...mails.map(({ from, subject }) => el('li', '', el('b', '', from), el('span', '', subject))));
  const light = (): void => {
    [...list.children].forEach((line, i) => line.classList.toggle('is-on', i === at));
    list.children[at]?.scrollIntoView({ block: 'nearest' });
  };
  const put = (i: number): void => {
    if (at >= mails.length) return;
    const { tray } = mails[at];
    if (TRAYS[i] !== tray) machine.mistake(tray === 'Now' ? 'That one was on fire' : tray === 'Bin' ? 'That one wanted the password' : 'That one could wait');
    (list.children[at] as HTMLElement).dataset.tray = TRAYS[i];
    if (++at === mails.length) return machine.done();
    light();
  };
  const stop = run((dt) => {
    if (at >= mails.length || time <= 0) return;
    time -= dt;
    (fuse.firstElementChild as HTMLElement).style.width = `${100 * Math.max(0, time) / seconds}%`;
    if (time <= 0) machine.mistake('The phone rings. They have started without the answer');
  });
  light();
  return {
    body: el('div', 'pc-post', fuse, list, el('div', 'pc-trays', ...TRAYS.map((tray, i) => press('pc-button', () => put(i), el('b', '', `${i + 1} `), tray === 'Now' ? 'Answer now' : tray)))),
    key: (event) => {
      const i = digit(event);
      if (i < 0 || i >= TRAYS.length) return false;
      put(i);
      return true;
    },
    stop,
  };
};

// --- Under the desk ---

const CORDS = ['#b9a26b', '#8d8f86', '#a7805d', '#7d8a72', '#9a8a9c', '#b07f6c'];
const SVG = 'http://www.w3.org/2000/svg';

function cord(from: number, to: number, bend: number, color: string): SVGElement[] {
  const swing = (bend - 0.5) * 260;
  const d = `M${from} 14 C${from + swing} 90 ${to - swing} 150 ${to} 226`;
  return [['#1c1712', 11], [color, 7]].map(([stroke, width]) => {
    const path = document.createElementNS(SVG, 'path');
    for (const [name, value] of Object.entries({ d, stroke, 'stroke-width': width, fill: 'none', 'stroke-linecap': 'round' })) path.setAttribute(name, String(value));
    return path;
  });
}

/** Dust, dark, and somebody’s lost slipper. One of these plugs is the right one. */
export const cable: Launch<CableTicket> = ({ rounds, things }, machine) => {
  let round = 0;
  const picture = document.createElementNS(SVG, 'svg');
  picture.setAttribute('viewBox', '0 0 600 240');
  picture.setAttribute('aria-hidden', 'true');
  const asks = el('p');
  const top = el('div', 'pc-things', ...things.map((thing) => el('span', '', thing)));
  const pull = (i: number): void => {
    const { ends, asked } = rounds[round];
    if (ends[asked] !== i) return machine.mistake(`That was the ${things[ends.indexOf(i)].toLowerCase()}. Somebody shouts upstairs`);
    if (++round === rounds.length) return machine.done();
    machine.note('Found it. The next one');
    show();
  };
  const plugs = el('div', 'pc-things', ...things.map((_, i) => press('pc-plug', () => pull(i), String(i + 1))));
  function show(): void {
    const { ends, asked, bend } = rounds[round];
    const x = (i: number): number => 600 * (i + 0.5) / ends.length;
    picture.replaceChildren(...ends.flatMap((end, i) => cord(x(i), x(end), bend[i], CORDS[i % CORDS.length])));
    asks.replaceChildren('Unplug the ', el('b', '', things[asked].toLowerCase()), `. ${round + 1} of ${rounds.length}`);
    [...top.children].forEach((thing, i) => thing.classList.toggle('is-on', i === asked));
  }
  show();
  const under = el('div', 'pc-under', asks, top, plugs);
  under.insertBefore(picture, plugs);
  return {
    body: under,
    key: (event) => {
      const i = digit(event);
      if (i < 0 || i >= things.length) return false;
      pull(i);
      return true;
    },
  };
};
