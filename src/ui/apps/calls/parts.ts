import { CALLER_LOOKS, missionPeople, type MissionLook } from '../../../game/art/missions.ts';
import { render } from '../../../game/art/pix.ts';
import { isMission, planOf, type CallerId } from '../../../game/life/missions.ts';
import type { Claim, Pursuer } from '../../../game/life/pressure.ts';
import { el } from '../../dom.ts';

const SIZE = 14;
const portraits = new Map<MissionLook, string>();

/** Who is on the line, and the wall they are standing in front of. */
const WALLS: Record<CallerId, string> = {
  raghu: '#e6b98a', imran: '#a8b9d8', savitri: '#b9d3b0', bittu: '#f0d58a', farida: '#f0b8a0', dharampal: '#d5dd9a', priya: '#a5d4d0', guddi: '#c9b2e6', aunty: '#d8c58f', leela: '#e3a79a', dsouza: '#c5d3dc',
};
export type Face = readonly [look: MissionLook, wall: string];
export const callerFace = (id: CallerId): Face => [CALLER_LOOKS[id], WALLS[id]];
const PURSUERS: Record<Pursuer, Face> = {
  aunty: ['m-aunty', '#d8c58f'], bank: ['bank', '#c5d3dc'], boss: ['m-boss', '#a9c79a'], police: ['m-police', '#d9c39a'], friend: ['follower', '#e8bfa6'],
};
/** Whoever was promised something has a face of their own. */
export function pursuerFace({ id, look }: Claim): Face {
  const mission = id.replace('promise:', '');
  return isMission(mission) ? callerFace(planOf(mission).caller) : PURSUERS[look];
}

/** Head and shoulders, cut from the drawing that walks about outside. */
function portrait(look: MissionLook): string {
  const known = portraits.get(look);
  if (known) return known;
  const pix = render({ ...missionPeople[look], frames: 1 });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), Math.round((SIZE - pix.w) / 2), 0);
  const url = canvas.toDataURL();
  portraits.set(look, url);
  return url;
}

export function photo([look, wall]: Face, size = 'size-11'): HTMLElement {
  const image = el('img', 'size-full [image-rendering:pixelated]');
  image.src = portrait(look);
  image.alt = '';
  const frame = el('span', `block shrink-0 overflow-hidden rounded-lg border-2 border-ink ${size}`, image);
  frame.style.background = wall;
  return frame;
}

export const caption = (text: string): HTMLElement => el('h3', 'mt-2 px-1 text-xs font-bold text-ink', text);
export const small = (text: string, className = ''): HTMLElement => el('p', `px-1 text-[11px] leading-snug text-ink/80 ${className}`, text);
