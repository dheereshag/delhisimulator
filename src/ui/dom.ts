import { icons, optionIcon, type IconId } from '../game/art/icons.ts';
import { Pix } from '../game/art/pix.ts';
import type { GameBridge, Tone } from '../game/bridge.ts';
import { named } from './name.ts';

const iconUrls = new Map<IconId, string>();

/** Draws an icon as a picture the page can show. */
export function iconUrl(id: IconId): string {
  const cached = iconUrls.get(id);
  if (cached) return cached;
  const pix = new Pix(16, 16);
  icons[id](pix);
  pix.outline();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, 16, 16), 0, 0);
  const url = canvas.toDataURL();
  iconUrls.set(id, url);
  return url;
}

export const TONES: Record<Tone, string> = { good: '#6db878', bad: '#e0604f', info: '#67b8ee', gold: '#f0c04a' };

type Child = Node | string | null | undefined | false;

/** Shorthand for building the page: tag, Tailwind classes, children. Text is always set as text, never as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children.filter((child): child is Node | string => !!child).map(child => typeof child === 'string' ? named(child) : child));
  return element;
}

/** A name and, quieter behind it on the same line, what there is to say about it. Only what does not fit goes on to a second line. */
export function inOneLine(name: string, detail?: Child, className = ''): HTMLElement {
  const gap = /[.!?:…”]$/.test(name) ? ' ' : ' · ';
  return el('span', className, name, detail && el('span', 'font-normal opacity-80', gap, detail));
}

export function icon(id: string, className = 'size-5'): HTMLImageElement {
  const image = el('img', className + ' shrink-0 [image-rendering:pixelated]');
  image.src = iconUrl(optionIcon(id, Object.hasOwn(icons, id) ? id as IconId : undefined));
  image.alt = '';
  return image;
}

/** A thin progress bar, 0 to 1. */
export function bar(value: number, color = '#f0a13c', className = 'h-1.5'): HTMLElement {
  const fill = el('div', 'h-full rounded-full');
  fill.style.width = `${Math.round(100 * Math.max(0, Math.min(1, value)))}%`;
  fill.style.background = color;
  return el('div', className + ' min-w-8 flex-1 overflow-hidden rounded-full bg-black/25', fill);
}

export function button(label: Child | Child[], onClick: () => void, { disabled = false, primary = false, className = '' } = {}): HTMLButtonElement {
  const look = primary ? 'bg-amber text-ink hover:brightness-110' : 'bg-white/70 text-ink hover:bg-amber/40';
  const element = el('button', `${look} cursor-pointer rounded-lg border-2 border-ink px-2 py-0.5 text-left text-[11.5px] font-bold ` +
    `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default disabled:opacity-45 ${className}`);
  element.type = 'button';
  element.disabled = disabled;
  element.append(...(Array.isArray(label) ? label : [label]).filter((child): child is Node | string => !!child));
  element.addEventListener('click', onClick);
  return element;
}

/** A row on a phone screen: picture, title with a few quieter words behind it, and something at the end. */
export function row(iconId: string | null, title: string, detail?: Child, end?: Child): HTMLElement {
  const text = typeof detail === 'string' ? [inOneLine(title, detail)] : [title, detail && el('div', 'font-normal text-ink/75', detail)];
  return el('div', 'flex items-center gap-2 rounded-lg bg-white/60 px-2 py-1',
    iconId && icon(iconId, 'size-5'),
    el('div', 'min-w-0 flex-1 text-[11px] leading-tight font-bold', ...text),
    end);
}

export function heading(text: string, end?: Child): HTMLElement {
  return el('h3', 'mt-2 mb-1 flex items-center justify-between text-[11px] font-bold tracking-wide text-ink/60 uppercase', text, end);
}

export { rupees } from '../game/format.ts';

/** A page that has been drawn again keeps the cursor on the button with the same name. */
export function keepFocus(root: HTMLElement): void {
  const { key } = (document.activeElement as HTMLElement | null)?.dataset ?? {};
  if (key) queueMicrotask(() => root.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true }));
}

/** Runs the street again, unless another window is still open over it. */
export function resumeIfClear(bridge: GameBridge): void {
  if (!document.querySelector('dialog[open]')) bridge.getCommands()?.setPaused(false);
}
