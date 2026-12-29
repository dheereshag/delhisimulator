import { avenues, campuses, ring } from '../game/district.ts';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/config.ts';
import { PX_PER_M } from '../game/art/scale.ts';
import { CROSSINGS } from '../game/traffic.ts';
import type { StreetMap } from '../game/types.ts';

type Point = StreetMap['player'];
type Place = StreetMap['places'][number];

const [west, east] = CROSSINGS;
const streets = `M0 375H${WORLD_WIDTH} M${west} 375V81H${east}V375 M136 375V224H232V153 M136 224H104V121H62 M1896 375V188H2088 M1064 375V280`;

/** The directory and the small HUD use the same world coordinates. */
const boulevards = avenues.map(y => {
  const dx = Math.sqrt(ring.radius ** 2 - (y - ring.y) ** 2);
  return 'M' + (ring.x - dx) + ' ' + y + 'h' + 2 * dx;
}).join(' ');
const offices = campuses.map(({ x, y }) =>
  `<rect x="${x}" y="${y}" width="320" height="160" rx="16" fill="#73638c"/>
   <rect x="${x + 10}" y="${y + 162}" width="98" height="60" fill="#67b8ee"/>`).join('');

export const plan = `
  <svg viewBox="0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
    <circle cx="${ring.x}" cy="${ring.y}" r="${ring.edge}" fill="#365954"/>
    <g fill="none" stroke="#ebc078" stroke-width="68">
      <circle cx="${ring.x}" cy="${ring.y}" r="${ring.radius}"/>
      <path d="M${ring.x} 375V${ring.y + ring.radius} ${boulevards}"/>
    </g>
    ${offices}
    <path fill="#365954" d="M0 0h270v276H0zM780 205h155v100H780zM1570 142h200v165h-200z"/>
    <rect x="1964" y="305" width="96" height="34" fill="#67b8ee"/>
    <path fill="#514c61" d="M1780 64h375v220h-375zM414 128h325v151H414zM1170 134h133v137h-133z"/>
    <path d="${streets}" fill="none" stroke="#c1ac8a" stroke-width="32" stroke-linejoin="round"/>
    <path d="M0 375H${WORLD_WIDTH}" stroke="#f6d38c" stroke-width="53"/>
    <path d="M0 375H${WORLD_WIDTH}" stroke="#866040" stroke-width="6" stroke-dasharray="28 18"/>
  </svg>`;

function position(element: HTMLElement, x: number, y: number): void {
  element.style.left = 100 * x / WORLD_WIDTH + '%';
  element.style.top = 100 * y / WORLD_HEIGHT + '%';
}

function marker(road: HTMLElement, point: Point, css: string, text: string): void {
  const pin = document.createElement('span');
  pin.className = css;
  pin.textContent = text;
  position(pin, point.x, point.y);
  road.append(pin);
}

function directoryRow(place: Place, i: number, player: Point, selected?: Place): HTMLElement {
  const row = document.createElement('li');
  const button = document.createElement('button');
  button.dataset.cmd = 'pin';
  button.dataset.index = String(i);
  button.setAttribute('aria-pressed', String(selected?.name === place.name));
  const number = document.createElement('b');
  number.textContent = String(i + 1);
  const distance = document.createElement('span');
  const metres = Math.round(Math.hypot(place.x - player.x, place.y - player.y) / PX_PER_M);
  distance.textContent = metres < 2 ? 'Here' : metres + ' m';
  button.append(number, place.name, distance);
  row.append(button);
  return row;
}

export function drawStreetMap(dialog: HTMLDialogElement, map: StreetMap, selected?: Place): void {
  const road = dialog.querySelector<HTMLElement>('.map-road')!;
  const list = dialog.querySelector('ol')!;
  road.innerHTML = plan;
  list.replaceChildren();
  let stagger = false;
  for (const [i, place] of map.places.entries()) {
    const market = place.y >= 280 && place.y < ring.gate;
    if (market) stagger = !stagger;
    const y = market ? (stagger ? 325 : 426) : place.y;
    marker(road, { x: place.x, y }, 'map-pin', String(i + 1));
    list.append(directoryRow(place, i, map.player, selected));
  }
  marker(road, map.scooter, 'scooter-dot', '');
  marker(road, map.player, 'player-dot', '');
}
