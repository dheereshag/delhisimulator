import { avenues, campuses, ring } from '../game/district.ts';
import { onCityMap, place, RUN, SPINE } from '../game/art/gali/plan.ts';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../game/config.ts';
import { distance } from '../game/format.ts';
import { PLACES, VIADUCT, type PlaceId } from '../game/places.ts';
import { CROSSINGS } from '../game/traffic.ts';
import type { StreetMap } from '../game/types.ts';
import { countrySheet, drawCountryMap, inCountry } from './countryMap.ts';

type Point = StreetMap['player'];
type Place = StreetMap['places'][number];

const [west, east] = CROSSINGS;
const streets = `M0 375H${WORLD_WIDTH} M${west} 375V81H${east}V375 M1896 375V188H2088 M1064 375V280`;

/** The directory and the small HUD use the same world coordinates. */
const boulevards = avenues.map(y => {
  const dx = Math.sqrt(ring.radius ** 2 - (y - ring.y) ** 2);
  return 'M' + (ring.x - dx) + ' ' + y + 'h' + 2 * dx;
}).join(' ');
/** Too narrow for the colour of a street, and not marked on any other map. */
const drawn = (at: typeof SPINE[number]): string => {
  const { x, y } = onCityMap(place(at));
  return `${x.toFixed(0)} ${y.toFixed(0)}`;
};
const farEnd = { x: RUN[0] + RUN[2], y: SPINE[1].y };
const lane = `<path d="M${SPINE.map(drawn).join(' L')}V375 M${drawn(SPINE[1])} L${drawn(farEnd)}" fill="none" stroke="#c1ac8a" stroke-width="15" stroke-linejoin="round"/>`;
const offices = campuses.map(({ x, y }) =>
  `<rect x="${x}" y="${y}" width="320" height="160" rx="16" fill="#73638c"/>
   <rect x="${x + 10}" y="${y + 162}" width="98" height="60" fill="#67b8ee"/>`).join('');

/** Ground colour, then whatever makes the place recognisable at the size of a stamp. Offsets are from its top left. */
const SIGHTS: Record<PlaceId, readonly [ground: string, marks: string]> = {
  station: ['#8fa3b8', '<path d="M30 30h140v50H30z" fill="#26549a"/><path d="M85 68V42l15 16 15-16v26" fill="none" stroke="#fff" stroke-width="9"/>'],
  maidan: ['#a08a52', '<ellipse cx="165" cy="115" rx="150" ry="92" fill="#7f9a4c"/><path d="M95 98h140v36H95z" fill="#e0c088"/>'],
  khau: ['#a4583f', '<path d="M14 26h108v44H14zM14 156h176v44H14z" fill="#f0b34a"/><path d="M14 58h108v12H14zM14 188h176v12H14z" fill="#d8432f"/>'],
  garden: ['#4f9350', '<path d="M118 0h24v230h-24zM142 142h140v24H142z" fill="#dcb98a"/><path d="M170 112V60h120v52z" fill="#c56a4a"/><path d="M196 60a34 34 0 0 1 68 0z" fill="#e8d2b0"/><ellipse cx="345" cy="160" rx="48" ry="28" fill="#67b8ee"/>'],
  akhada: ['#d89a5a', '<path d="M6 20h128v44H6z" fill="#8d9aa0"/><ellipse cx="56" cy="146" rx="46" ry="34" fill="#a8502f"/>'],
  gurudwara: ['#cfc6b2', '<path d="M55 104V46h140v58z" fill="#fff"/><path d="M88 46c0-46 74-46 74 0z" fill="#f0b428"/>'],
  colony: ['#b9a78c', '<path d="M55 106V16h140v90z" fill="#e8946a"/><path d="M75 34h20v14H75zm40 0h20v14h-20zm40 0h20v14h-20zM75 66h20v14H75zm40 0h20v14h-20zm40 0h20v14h-20z" fill="#fff1cf"/>'],
  park: ['#e8c06a', '<path d="M16 56l18-40 18 40M34 16h44" fill="none" stroke="#d8432f" stroke-width="9"/><circle cx="104" cy="80" r="18" fill="#3f8fc0"/>'],
  wheels: ['#c99a6b', '<path d="M8 0h160v84H8z" fill="#d9a066"/><path d="M12 4h152v22H12z" fill="#8e2f2a"/>'],
  socket: ['#a9bdb4', '<path d="M6 0h160v84H6z" fill="#e9efec"/><path d="M6 0h160v22H6z" fill="#1f5f58"/>'],
  family: ['#b9a78c', '<path d="M20 18h232v100H20z" fill="#eee8dc"/><path d="M20 18h232v24H20z" fill="#26549a"/>'],
  used: ['#c4ab78', '<path d="M164 14h72v60h-72z" fill="#3f8f8a"/><path d="M30 90h46v22H30zM92 90h46v22H92z" fill="#c03a34"/>'],
  yard: ['#a99a80', '<path d="M30 6h116v28H30z" fill="#23272d"/><path d="M260 50h60v44h-60z" fill="#8d6244"/><path d="M40 110h46v22H40zM100 110h46v22h-46z" fill="#6f8f98"/>'],
  popular: ['#8f5440', '<path d="M10 24h10v18h36V24h10" fill="none" stroke="#c08a5c" stroke-width="7"/>'],
  fittown: ['#e2701f', '<path d="M8 16h74v16H8z" fill="#fff"/><path d="M20 58h50" stroke="#fff" stroke-width="8"/><path d="M22 42h8v32h-8zM60 42h8v32h-8z" fill="#d93a7c"/>'],
  twentyfour: ['#b9c4c8', '<path d="M0 0h240v104H0z" fill="#22303b"/><path d="M14 44h84v46H14zM142 44h84v46h-84z" fill="#bff3ff"/>'],
  enclave: ['#4f8a4c', '<path d="M0 36h320v44H0z" fill="#8b8794"/><path d="M0 57h320" stroke="#f6e4b8" stroke-width="4" stroke-dasharray="20 16"/><circle cx="262" cy="20" r="13" fill="#f2a4c4"/><circle cx="262" cy="20" r="5" fill="#fff"/>'],
  permit: ['#bcae93', '<path d="M36 18h148v128H36z" fill="#d8c9a4"/><path d="M36 92h148v16H36z" fill="#23477a"/><path d="M96 108h28v38H96z" fill="#39433c"/><path d="M196 74h54v72h-54z" fill="#e9e6de"/>'],
  bazaar: ['#c99a6b', '<path d="M8 20h28v30H8zM74 20h28v30H74zM22 66h28v28H22z" fill="#d84a7c"/><path d="M41 20h28v30H41zM107 20h28v30h-28zM76 66h28v28H76z" fill="#3fa08a"/>'],
};

const sights = Object.entries(PLACES).map(([id, { rect: [x, y, w, h] }]) =>
  `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="14" fill="${SIGHTS[id as PlaceId][0]}"/>${SIGHTS[id as PlaceId][1]}</g>`).join('');

const LINE = (VIADUCT.top + VIADUCT.bottom) / 2;
const metro = `<path d="M0 ${LINE}H${WORLD_WIDTH}" stroke="#26549a" stroke-width="26"/>
    <path d="M0 ${LINE}H${WORLD_WIDTH}" stroke="#fff" stroke-width="8" stroke-dasharray="30 22"/>`;

export const plan = `
  <svg viewBox="0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
    <circle cx="${ring.x}" cy="${ring.y}" r="${ring.edge}" fill="#365954"/>
    <g fill="none" stroke="#ebc078" stroke-width="68">
      <circle cx="${ring.x}" cy="${ring.y}" r="${ring.radius}"/>
      <path d="M${ring.x} 375V${ring.y + ring.radius} ${boulevards}"/>
    </g>
    ${offices}
    ${sights}
    ${metro}
    <path fill="#365954" d="M0 0h270v276H0zM780 205h155v100H780zM1570 142h200v165h-200z"/>
    <rect x="1964" y="305" width="96" height="34" fill="#67b8ee"/>
    <path fill="#514c61" d="M1780 64h375v220h-375zM414 128h325v151H414zM1170 134h133v137h-133z"/>
    ${lane}
    <path d="${streets}" fill="none" stroke="#c1ac8a" stroke-width="32" stroke-linejoin="round"/>
    <path d="M0 375H${WORLD_WIDTH}" stroke="#f6d38c" stroke-width="53"/>
    <path d="M0 375H${WORLD_WIDTH}" stroke="#866040" stroke-width="6" stroke-dasharray="28 18"/>
    ${countrySheet}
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
  const away = document.createElement('span');
  const px = Math.hypot(place.x - player.x, place.y - player.y);
  away.textContent = px < 26 ? 'Here' : distance(px);
  button.append(number, place.name, away);
  row.append(button);
  return row;
}

export function drawStreetMap(dialog: HTMLDialogElement, map: StreetMap, selected?: Place): void {
  const road = dialog.querySelector<HTMLElement>('.map-road')!;
  const list = dialog.querySelector('ol')!;
  const away = inCountry(map.player);
  dialog.querySelector('h2')!.textContent = away ? 'Yellowfield and Sweetwell' : 'Uttam Nagar';
  dialog.querySelector('[data-map-hint]')!.textContent = away ? 'Straight-line distances' : 'Tap a place to pin it · Straight-line distances';
  if (away) return drawCountryMap(road, list, map);
  road.innerHTML = plan;
  list.replaceChildren();
  let stagger = false;
  for (const [i, place] of map.places.entries()) {
    const market = place.y >= 280 && place.y < ring.gate;
    if (market) stagger = !stagger;
    const y = market ? (stagger ? 325 : 426) : place.y;
    marker(road, { x: place.x, y }, 'map-pin', String(i + 1));
    list.append(directoryRow(place, i, onCityMap(map.player), selected));
  }
  for (const goal of map.goals ?? []) if (goal.y <= WORLD_HEIGHT) marker(road, goal, 'goal-dot', '');
  marker(road, onCityMap(map.scooter), 'scooter-dot', '');
  marker(road, onCityMap(map.player), 'player-dot', '');
}
