import type { HudEvent } from '../../game/bridge.ts';

export type Notice = Omit<Extract<HudEvent, { type: 'toast' }>, 'type'>;

const same = (a: Notice, b: Notice): boolean => a.title === b.title && a.text === b.text;

/** Whatever collected while he was busy, in `room` notes at most: repeats counted, and the rest in one line. */
export function merge(notices: readonly Notice[], room: number): Notice[] {
  const once = notices.filter((notice, i) => notices.findIndex(other => same(other, notice)) === i);
  const counted = once.map(notice => {
    const times = notices.filter(other => same(other, notice)).length;
    return times > 1 ? { ...notice, title: `${notice.title} ×${times}` } : notice;
  });
  if (counted.length <= room) return counted;
  const rest = counted.slice(room - 1);
  return [...counted.slice(0, room - 1), { title: `And ${rest.length} more`, text: rest.map(({ title }) => title).join(' · '), icon: 'mail' }];
}

/** Milliseconds one stays. A letter needs longer than a price. */
export const staying = ({ title, text = '' }: Notice): number => Math.min(10_000, Math.max(4200, 1800 + 45 * (title.length + text.length)));
