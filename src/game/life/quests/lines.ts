/** What the list needs to know about a line on it. */
export interface Line {
  /** Lower comes first. */
  order?: number;
  /** Nobody has said yes to it yet. */
  offer?: boolean;
  /** How things stand, with nowhere to go for it. */
  standing?: boolean;
  /** He is in the middle of it, and nothing else matters until it is over. */
  alone?: boolean;
}

/** Lines on the screen at a time, and how many of them may be offers. */
export const SHOWN = { all: 3, offers: 1 } as const;

const inOrder = <T extends Line>(lines: readonly T[]): T[] => [...lines].sort((a, b) => (a.order ?? 20) - (b.order ?? 20));

/** The few that he can keep in mind, the most urgent first. */
export function listed<T extends Line>(lines: readonly T[]): T[] {
  if (lines.some(({ alone }) => alone)) return lines.filter(({ alone }) => alone);
  let offers = 0;
  return inOrder(lines).filter(({ offer }) => !offer || ++offers <= SHOWN.offers).slice(0, SHOWN.all);
}

/** The one that the arrow follows: something he has taken on or chosen, never an offer or a mere state of affairs. */
export const leading = <T extends Line>(lines: readonly T[]): T | undefined => inOrder(lines).find(({ offer, standing }) => !offer && !standing);

/** Letters that fit on one line of the list, next to the clock. */
const ROOM = 64;

/** What fits beside the title, in whole sentences. The rest of it is read under Goals. */
export function briefly(title: string, detail: string): string {
  const sentences = detail.split(/(?<=[.!?]) /);
  while (sentences.length > 1 && title.length + 3 + sentences.join(' ').length > ROOM) sentences.pop();
  return sentences.join(' ').replace(/(?<=[^.])\.$/, '');
}
