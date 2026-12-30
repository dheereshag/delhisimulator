import { firstDraft, type Figure } from '../../life/body.ts';
import type { FaceMood } from '../../life/dating/script.ts';
import type { WomanId } from '../../life/dating/state.ts';
import { HAIR_COLORS, type Look } from '../../life/look.ts';
import { hair, HEAD_HEIGHT, onHead, turned, type Head } from '../figure/hair.ts';
import { paintFigure, sitterOf, STILL } from '../figure/portrait.ts';
import { mix, ramp, Solid, type Ring, type Spot3 } from '../figure/solid.ts';
import { Pix, type Sprite } from '../pix.ts';
import { APPEARANCE, type Appearance, type Clothes } from './wardrobe.ts';

/** From the crown of the head down to the elbows. A table hides the rest. */
export const BUST = { w: 68, h: 82, crown: 14 } as const;

/** What she is doing at this moment. Angles are in radians; 0 is towards us and positive is to our right. */
export interface Pose { yaw: number; look: number; nod: number; breath: number; blink: boolean; talk: boolean; face: FaceMood }

const SKULL: readonly Ring[] = [
  { y: 0, a: 1, d: 1 }, { y: 1.5, a: 6, d: 6.4 }, { y: 6, a: 9.6, d: 10.4 }, { y: 13, a: 10, d: 10.8 }, { y: 18.5, a: 8.9, d: 9.8, z: 0.5 },
  { y: 23.4, a: 5.8, d: 7.2, z: 1.7 }, { y: HEAD_HEIGHT - 0.5, a: 2.2, d: 3.4, z: 3.2 },
];
const SHOULDER = 6;
const FLOOR = BUST.h - BUST.crown - HEAD_HEIGHT;

const body = ({ yaw }: Pose, { x, y, z }: Spot3): Spot3 => ({ x: x * Math.cos(yaw) + z * Math.sin(yaw), y, z: z * Math.cos(yaw) - x * Math.sin(yaw) });

/** Her clothes are cut loosely, and the trim runs round the neck. */
function trunk(solid: Solid, pose: Pose, { top, trim, wrap, wrapColor }: Clothes): void {
  const b = pose.breath * 0.7;
  const rings: Ring[] = [
    { y: SHOULDER - 2.6, a: 5, d: 4.6 }, { y: SHOULDER - 0.6, a: 9, d: 5.6 }, { y: SHOULDER + 3, a: 12, d: 6.8 + b }, { y: SHOULDER + 12, a: 11.4, d: 7.6 + b },
    { y: SHOULDER + 24, a: 10.6, d: 7 }, { y: FLOOR + 4, a: 12, d: 7.6 },
  ];
  const [cloth, edge, over] = [ramp(top), ramp(trim), ramp(wrapColor)];
  solid.lathe(rings, pose.yaw, (x, y, z) => {
    if (z > 0 && y < SHOULDER + 7 && Math.abs(x) < 1.2) return edge;
    if (y < SHOULDER - 0.2) return edge;
    if (wrap === 'sari' && z > -2 && x + (y - SHOULDER) * 0.62 > 4 && x + (y - SHOULDER) * 0.62 < 7) return edge;
    if (wrap === 'sari' && z > -2 && x + (y - SHOULDER) * 0.62 >= 7) return ramp(mix(top, '#1f1a3a', 0.16));
    if (wrap === 'jacket' && (z < 0 || Math.abs(x) > 4.6 - (y - SHOULDER) * 0.04)) return over;
    if (wrap === 'shawl' && (Math.abs(x) > 5.4 || z < 0) && y < SHOULDER + 28) return (Math.round(y) % 9 === 0) ? ramp(mix(wrapColor, '#fff0d0', 0.4)) : over;
    return cloth;
  });
}

function arms(solid: Solid, pose: Pose, { top, wrap, wrapColor }: Clothes, skin: string): void {
  const sleeve = ramp(wrap === 'jacket' || wrap === 'shawl' ? wrapColor : top);
  for (const side of [-1, 1]) {
    const shoulder = body(pose, { x: side * 12, y: SHOULDER + 4.6, z: -0.4 });
    const elbow = body(pose, { x: side * 14, y: SHOULDER + 21, z: 0.6 });
    const hand = body(pose, { x: side * 9, y: FLOOR + 3, z: 9 });
    solid.limb([shoulder, elbow, hand], [3.7, 3.2, 2.5], along => along < (wrap === 'sari' ? 0.34 : 0.7) ? sleeve : ramp(skin));
  }
}

function round(solid: Solid, pose: Pose, { wrap, wrapColor, trim }: Clothes): void {
  const at = (x: number, y: number, z: number, radius: number, color: string, squash = 1): void => { solid.ball(body(pose, { x, y, z }), radius, ramp(color), squash); };
  if (wrap === 'scarf') {
    for (const [x, y, z] of [[-6, 1, 3], [-3, 3, 6], [0, 4, 7.4], [3, 3, 6], [6, 1, 3]]) at(x, SHOULDER - 3 + y, z, 3.2, wrapColor, 0.8);
    solid.limb([body(pose, { x: 4, y: SHOULDER + 2, z: 7 }), body(pose, { x: 6, y: SHOULDER + 22, z: 8 })], [2.6, 2.9], () => ramp(wrapColor));
  }
  if (wrap === 'headphones') {
    for (const side of [-1, 1]) at(side * 7, SHOULDER + 1, 5.4, 3, '#6fc6c2');
    for (const x of [-4.4, -1.6, 1.6, 4.4]) at(x, SHOULDER + 2.6 - Math.abs(x) * 0.24, 7, 1.3, wrapColor);
  }
  if (wrap === 'strap') solid.limb([body(pose, { x: 7, y: SHOULDER - 1, z: 4 }), body(pose, { x: 0, y: SHOULDER + 14, z: 9 }), body(pose, { x: -9, y: SHOULDER + 28, z: 7 })], [1.1, 1.1, 1.1], () => ramp(wrapColor));
  if (wrap === 'badge') {
    at(-6, SHOULDER + 9, 7.4, 1.9, wrapColor);
    for (const side of [-1, 1]) at(side * 3.4, SHOULDER - 0.6, 5.6, 2, trim, 0.7);
  }
}

// --- Her head ---

function feature(at: Head, x: number, y: number, z: number, paint: (place: Spot3, width: number) => void): void {
  const angle = at.yaw + Math.asin(x / 12);
  if (Math.cos(angle) < 0.12) return;
  const width = Math.min(1, Math.cos(angle) + 0.12);
  const place = onHead(at, { x, y: y + at.nod, z });
  paint({ ...place, x: place.x - 2.4 * (1 - width) * Math.sign(angle) }, width);
}

/** How far each brow is lifted at its inner and outer end, and whether the eyes are half shut. */
const BROWS: Readonly<Record<FaceMood, readonly [inner: number, outer: number]>> = {
  calm: [0, 0], smile: [0, 0], laugh: [-1, 0], away: [0, 0], down: [-1, 1], cross: [1, -1], surprised: [-2, -2], warm: [-1, 0],
};
const SHUT: readonly FaceMood[] = ['laugh'];
const LOW: readonly FaceMood[] = ['down'];

function eyes(solid: Solid, at: Head, { skin, hairColor }: Appearance, { face, blink }: Pose): void {
  const [lash, brow, lid] = ['#1c1420', mix(HAIR_COLORS[hairColor].color, skin, 0.1), mix(skin, '#1f1a3a', 0.22)];
  const [inner, outer] = BROWS[face];
  for (const side of [-1, 1]) feature(at, side * 4.6, 14, 9.4, ({ x, y, z }, width) => {
    const wide = Math.max(2, Math.round(4 * width));
    const left = Math.round(x - wide / 2);
    const half = Math.ceil(wide / 2);
    solid.mark(left, y - 5 + (side < 0 ? outer : inner), z, half, 1, brow).mark(left + half, y - 5 + (side < 0 ? inner : outer), z, wide - half + 1, 1, brow);
    if (SHUT.includes(face)) return void solid.mark(left, y + 1, z, 1, 1, lash).mark(left + 1, y, z, wide - 2, 1, lash).mark(left + wide - 1, y + 1, z, 1, 1, lash);
    if (blink || LOW.includes(face)) return void solid.mark(left, y, z, wide, 1, lid).mark(left, y + 1, z, wide, 1, lash);
    solid.mark(left - (side < 0 ? 1 : 0), y - 1, z, wide + 1, 1, lash).mark(left, y, z, wide, 2, '#f6efe6');
    const glance = Math.sin(at.yaw) * 0.8 + (face === 'away' ? 1.4 : 0);
    solid.mark(Math.round(x - 1 + glance), y, z, 2, 2, '#2a1a18').mark(Math.round(x - 1 + glance), y, z, 1, 1, '#8a6a58');
  });
}

function mouth(solid: Solid, at: Head, { skin }: Appearance, { face, talk }: Pose): void {
  const lips = mix(skin, '#a8283c', 0.55);
  feature(at, 0, 21.4, 9.2, ({ x, y, z }, width) => {
    const half = Math.max(1, Math.round(3 * width));
    if (face === 'laugh') return void solid.mark(x - half, y - 1, z, half * 2 + 1, 1, lips).mark(x - half + 1, y, z, half * 2 - 1, 2, '#5a1420').mark(x - half + 1, y, z, half * 2 - 1, 1, '#fff6ea');
    if (face === 'surprised') return void solid.mark(x - 1, y - 1, z, 3, 3, lips).mark(x, y, z, 1, 1, '#5a1420');
    const curl = face === 'smile' || face === 'warm' ? -1 : face === 'down' || face === 'cross' ? 1 : 0;
    solid.mark(x - half + 1, y, z, half * 2 - 1, 1, lips).mark(x - half, y + curl, z, 1, 1, lips).mark(x + half, y + curl, z, 1, 1, lips);
    solid.mark(x - half + 2, y + 1, z, Math.max(1, half * 2 - 3), 1, talk ? '#5a1420' : mix(skin, '#a8283c', 0.3));
  });
}

function face(solid: Solid, at: Head, who: Appearance, pose: Pose): void {
  const shade = mix(who.skin, '#1f1a3a', 0.28);
  eyes(solid, at, who, pose);
  feature(at, 0, 16, 11.4, ({ x, y, z }) => solid.mark(x - 1, y + 2, z, 3, 1, shade).mark(x + (at.yaw < 0 ? -1 : 1), y, z, 1, 2, shade));
  mouth(solid, at, who, pose);
  if (pose.face === 'warm' || pose.face === 'laugh') for (const side of [-1, 1]) feature(at, side * 6.4, 18.4, 8, ({ x, y, z }) => solid.mark(x - 1, y, z, 3, 1, mix(who.skin, '#e0506a', 0.32)));
  if (who.glasses === 'round') for (const side of [-1, 1]) feature(at, side * 4.6, 14, 10.4, ({ x, y, z }, width) => {
    const w = Math.max(4, Math.round(7 * width));
    const [left, top, rim] = [x - w / 2, y - 2, '#8a5a34'];
    solid.mark(left + 1, top, z, w - 2, 1, rim).mark(left + 1, top + 5, z, w - 2, 1, rim).mark(left, top + 1, z, 1, 4, rim).mark(left + w - 1, top + 1, z, 1, 4, rim);
  });
}

function ornaments(solid: Solid, at: Head, { braid, hairColor }: Appearance, clothes: Clothes, pose: Pose): void {
  const hairs = ramp(HAIR_COLORS[hairColor].color);
  if (braid) for (let i = 0; i < 15; i++) solid.ball(body(pose, { x: 8 + (i % 2) * 0.9, y: -7 + i * 2.1, z: 5 + Math.min(i / 2, 3) }), i === 14 ? 1.2 : 2.7 - i * 0.07, i === 13 ? ramp('#e8604f') : hairs, 0.8);
  if (clothes.earrings) for (const side of [-1, 1]) solid.ball(onHead(at, { x: side * 10.4, y: 19, z: 1 }), 1.5, ramp(clothes.earrings));
  if (clothes.hat !== 'helmet') return;
  const rings: Ring[] = [{ y: -5, a: 4, d: 5 }, { y: -3, a: 9.4, d: 10.4 }, { y: 2, a: 12.6, d: 13.4 }, { y: 7, a: 13, d: 14 }];
  turned(solid, at, rings, (x, y) => Math.abs(x) < 1.6 && y < 6 ? ramp('#fff3c8') : ramp('#f2c230'));
}

const lookOf = ({ hair: style, hairColor }: Appearance): Look => ({ ...firstDraft().look, hair: style, hairColor });

/** Head and shoulders of one of the six, with her chin at a fixed height so that heads line up along a table. */
export function paintWoman(p: Pix, x: number, y: number, id: WomanId, clothes: Clothes, pose: Pose): void {
  const who = APPEARANCE[id];
  const solid = new Solid(BUST.w, BUST.h, BUST.w / 2, BUST.crown + HEAD_HEIGHT);
  const lean = body(pose, { x: 0, y: 0, z: 2 });
  const head: Head = { x: lean.x, y: -HEAD_HEIGHT, z: lean.z, yaw: pose.yaw + pose.look, nod: pose.nod, skull: SKULL };
  const skin = ramp(who.skin);
  trunk(solid, pose, clothes);
  arms(solid, pose, clothes, who.skin);
  solid.limb([body(pose, { x: 0, y: -5, z: 0 }), body(pose, { x: 0, y: SHOULDER, z: 0 })], [3.8, 4.4], () => ramp(mix(who.skin, '#1f1a3a', 0.2)));
  turned(solid, head, SKULL, skin);
  for (const side of [-1, 1]) solid.ball(onHead(head, { x: side * 9.8, y: 14 + pose.nod * 0.5, z: -0.6 }), 2.1, skin, 1.3);
  face(solid, head, who, pose);
  hair(solid, head, lookOf(who));
  round(solid, pose, clothes);
  ornaments(solid, head, who, clothes, pose);
  solid.onto(p, x, y);
}

/** The same picture of him, in whatever he is wearing. */
export function paintHim(p: Pix, x: number, y: number, figure: Figure, { yaw, look, nod, breath, blink }: Pose): void {
  const sitter = sitterOf(figure);
  paintFigure(p, x + BUST.w / 2, y + BUST.crown + sitter.height, sitter, { ...STILL, unladen: true, yaw, look, nod, breath, blink });
}

export const REST: Pose = { yaw: 0, look: 0, nod: 0, breath: 0, blink: false, talk: false, face: 'calm' };
/** A small portrait for the telephone. */
export const portraitOf = (id: WomanId, clothes: Clothes, face: FaceMood = 'smile'): Sprite => ({
  w: 44, h: 44, draw: p => paintWoman(p, -12, -8, id, clothes, { ...REST, yaw: -0.25, face }),
});
