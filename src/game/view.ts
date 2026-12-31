/** How far back the camera stands: at least so many game pixels fit into the window. */
export const VIEWS = {
  near: { name: 'Close', w: 420, h: 260 },
  normal: { name: 'Normal', w: 540, h: 330 },
  far: { name: 'Far', w: 700, h: 430 },
} as const;
export type ViewId = keyof typeof VIEWS;

export interface ViewSize { width: number; height: number; zoom: number }

/** What the camera is on, when that is not the open street: a stage of some size, or a minigame. */
export type Focus = { w: number; h: number } | 'game' | null;

/** Minigames are drawn for about this much, whatever he chose for the street. */
const GAME = { w: 420, h: 240 } as const;

/** The largest zoom that still shows so much. Every game pixel covers a whole number of the screen's own, so a sharp screen has steps in between. */
function zoomFor({ w, h }: { w: number; h: number }, innerWidth: number, innerHeight: number, steps: number): number {
  return Math.max(1, Math.floor(Math.min(innerWidth / w, innerHeight / h) * steps)) / steps;
}

/** Where zoom has only whole steps, the next one back may show far more than was asked for. The traffic does not reach that far. */
const TOO_MUCH = 1.35;

/** The smallest zoom at which a stage fills the window. */
const coverZoom = ({ w, h }: { w: number; h: number }, innerWidth: number, innerHeight: number, steps: number): number =>
  Math.ceil(Math.max(innerWidth / w, innerHeight / h) * steps) / steps;

/**
 * A small stage brings the camera closer so that it fills the window, but never closer than Close, or than Normal for
 * whoever chose Far, unless it would otherwise lie in the middle like a stamp.
 */
export function viewSize(id: ViewId, innerWidth: number, innerHeight: number, ratio = 1, focus: Focus = null): ViewSize {
  const steps = Math.max(1, ratio);
  const zoomOf = (size: { w: number; h: number }): number => zoomFor(size, innerWidth, innerHeight, steps);
  let zoom = zoomOf(focus === 'game' ? GAME : VIEWS[id]);
  if (innerWidth / zoom > VIEWS[id].w * TOO_MUCH && innerHeight / zoom > VIEWS[id].h * TOO_MUCH) zoom += 1 / steps;
  if (focus && focus !== 'game') {
    const closest = zoomOf(focus.w < innerWidth / zoom ? GAME : VIEWS[id === 'far' ? 'normal' : 'near']);
    zoom = Math.max(zoom, Math.min(coverZoom(focus, innerWidth, innerHeight, steps), closest));
  }
  return { width: Math.ceil(innerWidth / zoom), height: Math.ceil(innerHeight / zoom), zoom };
}

/** The distances that differ in this window, nearest first. A small window without half steps has only two. */
export function distinctViews(innerWidth: number, innerHeight: number, ratio = 1): ViewId[] {
  const zoom = (id: ViewId): number => viewSize(id, innerWidth, innerHeight, ratio).zoom;
  const ids = Object.keys(VIEWS) as ViewId[];
  return ids.filter((id, i) => ids.findIndex(other => zoom(other) === zoom(id)) === i);
}

/** A stage smaller than the window stands in the middle of it. */
export function centred([x, y, w, h]: readonly [number, number, number, number], width: number, height: number): [number, number, number, number] {
  const [wide, tall] = [Math.max(w, width), Math.max(h, height)];
  return [x - Math.floor((wide - w) / 2), y - Math.floor((tall - h) / 2), wide, tall];
}

/** Whether a point is on the screen, or no further outside than the margin. How much that is depends on the window, so nothing should guess it. */
export function inPicture({ x, y, width, height }: { x: number; y: number; width: number; height: number }, at: { x: number; y: number }, margin = 0): boolean {
  return at.x > x - margin && at.x < x + width + margin && at.y > y - margin && at.y < y + height + margin;
}

const KEY = 'delhisimulator-view';

export function savedView(): ViewId {
  try {
    const id = localStorage.getItem(KEY);
    return id && Object.hasOwn(VIEWS, id) ? id as ViewId : 'normal';
  } catch {
    return 'normal';
  }
}

let focus: Focus = null;
export const currentFocus = (): Focus => focus;

/** Turns the camera to a stage, a minigame or, with null, the street. The game hears of it as it would of a new window size. */
export function focusOn(next: Focus): void {
  focus = next;
  window.dispatchEvent(new Event('resize'));
}

/** The window listens for its own size, so it is told that its size has changed. */
export function chooseView(id: ViewId): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Without storage the choice cannot be kept, and the camera stays where it is.
  }
  window.dispatchEvent(new Event('resize'));
}
