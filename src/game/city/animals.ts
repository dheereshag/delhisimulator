export type Pet = readonly [coat: string, name: string, x: number, y: number];

export const DOGS: readonly Pet[] = [
  ['dog-brown', 'Biscuit', 966, 1262], ['dog-black', 'Manager', 1026, 684], ['dog-cream', 'Butter', 1290, 1372], ['dog-brown', 'Token', 1040, 536],
  ['dog-black', 'Ticket', 1650, 1580], ['dog-cream', 'Naan', 836, 1908], ['dog-brown', 'Umpire', 560, 1362], ['dog-cream', 'Sunday', 1290, 812],
];

/** `roam` is how far to either side she grazes. */
export type Grazer = readonly [coat: string, x: number, y: number, roam: number];

export const COWS: readonly Grazer[] = [
  ['cow-white', 500, 1564, 10], ['cow-black', 606, 1552, 6], ['cow-white', 1700, 1966, 16], ['cow-black', 1350, 716, 14], ['cow-white', 1012, 1240, 0], ['cow-black', 612, 886, 10],
];
export const ROAM_DEPTH = 0.4;
