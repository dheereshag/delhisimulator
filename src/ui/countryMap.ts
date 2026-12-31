import { DIGGINGS, HIGHWAY, HOUSE, LAND, LANE_DOWN, local, NARROW, OLD_ROAD, ONIONS, PLOT, POND, RAILWAY, RIVER, SPOTS, STRIP, TOLL, TURNING, VILLAGE_ROAD, WIDE } from '../game/art/country/plan.ts';
import { ACRES, PLACES as STRIPS } from '../game/art/country/acres.ts';
import { FIELD_IDS, FOR_SALE, type FieldId } from '../game/life/farm/acres.ts';
import type { Rect } from '../game/map.ts';
import { distance } from '../game/format.ts';
import { stageAt } from '../game/places.ts';
import type { StreetMap } from '../game/types.ts';

type Point = StreetMap['player'];

/** On the sheet of the city the countryside lies this far south, where the small map finds it and the big one does not. */
const SHEET = 2900;
const indoors = ({ x, y }: Point): boolean => stageAt(x, y) === 'farmhouse';
export const inCountry = (at: Point): boolean => stageAt(at.x, at.y) === 'country' || indoors(at);
/** Whoever is in the farmhouse is where the farmhouse is. */
const onLand = (at: Point): Point => indoors(at) ? HOUSE : local(at);
export const onCountrySheet = (at: Point): Point => {
  const { x, y } = onLand(at);
  return { x, y: SHEET + y };
};
/** What the small map calls the ground under him: the road, or one of the two villages. */
export function countryName(at: Point): string {
  const { x, y } = onLand(at);
  if (y < RAILWAY.bottom) return 'Highway to Jaipur';
  return x < LANE_DOWN.x ? 'Yellowfield' : 'Sweetwell';
}

const rect = ([x, y, w, h]: Rect, fill: string, rx = 0): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const HOUSES: readonly Point[] = [
  { x: 602, y: 880 }, { x: 730, y: 880 }, { x: 850, y: 876 }, { x: 962, y: 876 }, { x: 1092, y: 780 }, { x: 1216, y: 780 },
  { x: 1432, y: 630 }, { x: 1838, y: 630 }, { x: 1954, y: 630 }, { x: 2058, y: 630 }, { x: 1700, y: 878 }, { x: 1806, y: 878 },
];
const SIGHTS = [
  [SPOTS.diner, '#a5382f', 110, 46], [SPOTS.pump, '#d9402f', 40, 30], [SPOTS.accountant, '#c9a03a', 90, 44], [SPOTS.grocery, '#3f8f7a', 80, 44], [SPOTS.shrines, '#f4eedb', 130, 48],
  [SPOTS.council, '#d9a441', 90, 46], [SPOTS.school, '#e2bf68', 130, 48], [SPOTS.dairy, '#5fa0c4', 110, 46],
] as const;

const fields = ([[120, 190, 210, 70], [690, 196, 300, 90], [1220, 200, 700, 80], [1400, 540, 600, 60], [1300, 740, 170, 160]] as const).map(area => rect(area, '#c9b04a', 8)).join('');

/** Fields, water, rails and roads, in the order in which they were there. */
const countryside = `
  <rect width="${LAND.w}" height="${LAND.h}" fill="#5f8a4c"/>
  ${fields}
  <rect y="${RIVER}" width="${LAND.w}" height="${LAND.h - RIVER}" fill="#5f9fc0"/>
  <ellipse cx="${POND[0] + POND[2] / 2}" cy="${POND[1] + POND[3] / 2}" rx="${POND[2] / 2}" ry="${POND[3] / 2}" fill="#5f9fc0"/>
  <path d="M0 ${(RAILWAY.top + RAILWAY.bottom) / 2}H${LAND.w}" stroke="#4a3f3a" stroke-width="22"/>
  <path d="M0 ${(RAILWAY.top + RAILWAY.bottom) / 2}H${LAND.w}" stroke="#d8c9a4" stroke-width="8" stroke-dasharray="14 14"/>
  <g fill="none" stroke="#f6d38c" stroke-width="${WIDE * 1.7}"><path d="M0 ${HIGHWAY.y}H${LAND.w}"/><path d="M${TURNING.x} ${HIGHWAY.y}V${OLD_ROAD.y}H${OLD_ROAD.from}"/></g>
  <path d="M${LANE_DOWN.x} ${OLD_ROAD.y}V${VILLAGE_ROAD.y}M${VILLAGE_ROAD.from} ${VILLAGE_ROAD.y}H${VILLAGE_ROAD.to}" fill="none" stroke="#c1ac8a" stroke-width="${NARROW * 1.7}"/>
  ${rect(DIGGINGS, '#a08050')}${rect([TOLL.x - 70, HIGHWAY.y - 50, 140, 22], '#26549a')}
  ${rect(PLOT, '#8a6a48', 8)}${STRIPS.map(({ x, y }) => rect([x, y, STRIP.w, STRIP.h], '#6b4d33')).join('')}${rect(ONIONS, '#7fb06a')}
  ${HOUSES.map(({ x, y }) => rect([x - 40, y - 20, 80, 40], '#b98d6a', 4)).join('')}
  ${SIGHTS.map(([{ x, y }, fill, w, h]) => rect([x - w / 2, y - h, w, h], fill, 4)).join('')}
  ${[SPOTS.well, SPOTS.squareWell, SPOTS.fieldWell].map(({ x, y }) => `<circle cx="${x}" cy="${y - 10}" r="18" fill="#26343c"/>`).join('')}<circle cx="${SPOTS.pit.x}" cy="${SPOTS.pit.y}" r="36" fill="#a8502f"/>`;

/** Hangs below the city in the small map's drawing. */
export const countrySheet = `<g transform="translate(0 ${SHEET})">${countryside}</g>`;

const TITLES = [[900, 1072, 'Yellowfield'], [1850, 1072, 'Sweetwell'], [560, 62, 'Highway to Jaipur'], [292, 730, 'Plot 214/2']] as const;
const titles = TITLES.map(([x, y, name]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="58" font-weight="700" fill="#fff8e7" stroke="#1d1719" stroke-width="12" paint-order="stroke">${name}</text>`).join('');
/** The big sheet is square, and so the land lies in the middle of it, with more fields to the north and the far bank to the south. */
const MARGIN = (LAND.w - LAND.h) / 2;
const WATER = MARGIN * 0.45;
const beyond = `
  ${rect([0, -MARGIN, LAND.w, MARGIN + 1], '#5f8a4c')}${rect([0, LAND.h - 1, LAND.w, WATER + 1], '#5f9fc0')}${rect([0, LAND.h + WATER, LAND.w, MARGIN - WATER], '#5f8a4c')}
  ${([[90, 0.2, 420, 0.3], [640, 0.12, 760, 0.26], [1560, 0.3, 480, 0.34], [380, 0.6, 820, 0.22]] as const).map(([x, y, w, h]) => rect([x, -MARGIN * (1 - y), w, MARGIN * h], '#c9b04a', 8)).join('')}
  ${([[160, 620], [980, 540], [1700, 360]] as const).map(([x, w]) => rect([x, LAND.h + MARGIN * 0.62, w, MARGIN * 0.24], '#c9b04a', 8)).join('')}`;
/** The fields that are his carry their names. */
const named = (owned: readonly FieldId[]): string => owned.map(id => {
  const [x, y, w, h] = ACRES[id].rect;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="none" stroke="#ffd24a" stroke-width="8"/><text x="${x + w / 2}" y="${y + h / 2 + 16}" text-anchor="middle" font-size="46" font-weight="700" fill="#ffe08a" stroke="#1d1719" stroke-width="11" paint-order="stroke">${FOR_SALE[id].name}</text>`;
}).join('');
const sheet = (owned: readonly FieldId[]): string => `<svg viewBox="0 ${-MARGIN} ${LAND.w} ${LAND.w}" aria-hidden="true">${beyond}${countryside}${titles}${named(owned)}</svg>`;

const PLACES: ReadonlyArray<readonly [name: string, at: Point]> = [
  ['Diner', SPOTS.diner], ['Toll plaza', { x: TOLL.x, y: HIGHWAY.y }], ['Slow petrol', SPOTS.pump], ['Brick kiln', SPOTS.kiln], ['Bus stop', SPOTS.busStop], ['Land records', SPOTS.accountant], ['Lalit Stores', SPOTS.grocery],
  ['Village council', SPOTS.council], ['School', SPOTS.school], ['Big tree in the square', SPOTS.square], ['Farm gate', SPOTS.gate], ['Sweetwell Milk', SPOTS.dairy], ['Well in the square', SPOTS.squareWell], ['Field well', SPOTS.fieldWell], ['The sweet well', SPOTS.well], ['Wrestling pit', SPOTS.pit], ['Market ground', SPOTS.market],
];

function pin(road: HTMLElement, { x, y }: Point, css: string, text = ''): void {
  const mark = document.createElement('span');
  mark.className = css;
  mark.textContent = text;
  mark.style.left = 100 * x / LAND.w + '%';
  mark.style.top = 100 * (y + MARGIN) / LAND.w + '%';
  road.append(mark);
}

function row(name: string, i: number, px: number): HTMLElement {
  const [item, line, number, away] = [document.createElement('li'), document.createElement('div'), document.createElement('b'), document.createElement('span')];
  line.className = 'flex items-center gap-2 border-b border-ink/15 px-1 py-1';
  number.textContent = String(i + 1);
  away.textContent = px < 26 ? 'Here' : distance(px);
  line.append(number, name, away);
  item.append(line);
  return item;
}

/** The same dialog, fourteen kilometres further out. */
export function drawCountryMap(road: HTMLElement, list: HTMLElement, { player, scooter, goals = [], fields = [] }: StreetMap): void {
  const me = onLand(player);
  road.innerHTML = sheet(FIELD_IDS.filter(id => fields.includes(id)));
  list.replaceChildren(...PLACES.map(([name, at], i) => row(name, i, Math.hypot(at.x - me.x, at.y - me.y))));
  for (const [i, [, at]] of PLACES.entries()) pin(road, at, 'map-pin', String(i + 1));
  for (const goal of goals) if (inCountry(goal)) pin(road, onLand(goal), 'goal-dot');
  if (inCountry(scooter)) pin(road, onLand(scooter), 'scooter-dot');
  pin(road, me, 'player-dot');
}
