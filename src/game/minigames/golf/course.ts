export interface Point { x: number; y: number }
type Oval = readonly [x: number, y: number, rx: number, ry: number];
export interface Hole {
  name: string;
  par: number;
  tee: Point;
  cup: Point;
  green: Oval;
  fairway: readonly Oval[];
  sand: readonly Oval[];
  water: readonly Oval[];
  /** Trunks. The leaves above them catch anything that is not high enough yet. */
  trees: readonly Point[];
  /** Walks up and down here, and owns the place. */
  peacock?: readonly [Point, Point];
  /** From a man who has carried clubs over it for twenty-six years. */
  tips: readonly string[];
}

/** The painted sheet. Everybody plays inside the inner part, whatever the size of the screen. */
export const SHEET = { w: 560, h: 340 } as const;
export const BOUNDS = { left: 92, right: 468, top: 54, bottom: 286 } as const;

export const COURSE: readonly Hole[] = [
  {
    name: 'The Handshake', par: 3, tee: { x: 116, y: 214 }, cup: { x: 420, y: 138 }, green: [414, 140, 38, 24],
    fairway: [[180, 204, 70, 24], [270, 182, 70, 26], [350, 160, 60, 24]], sand: [[372, 186, 24, 9]], water: [], trees: [{ x: 240, y: 132 }, { x: 300, y: 122 }, { x: 330, y: 236 }],
    tips: ['Left of the sand, sir. The sand is for people who aim at it.', 'Now it is a small walk for the ball. Do not hurry it.'],
  },
  {
    name: 'His Lawn', par: 3, tee: { x: 114, y: 120 }, cup: { x: 424, y: 214 }, green: [420, 214, 34, 26],
    fairway: [[176, 126, 64, 24], [256, 146, 60, 26], [336, 182, 64, 28]], sand: [[424, 176, 22, 8]], water: [[290, 232, 46, 17]], trees: [{ x: 236, y: 204 }, { x: 356, y: 124 }],
    peacock: [{ x: 322, y: 150 }, { x: 322, y: 206 }],
    tips: ['That is the peacock. He was here before the club. He takes a ball if he likes the colour.', 'Wait until he has turned round. He likes to be waited for.'],
  },
  {
    name: 'The Committee', par: 3, tee: { x: 118, y: 236 }, cup: { x: 408, y: 92 }, green: [404, 94, 36, 20],
    fairway: [[176, 230, 60, 20], [226, 192, 44, 26], [300, 152, 60, 22], [352, 118, 44, 18]], sand: [[356, 84, 18, 9], [430, 126, 24, 8]], water: [[318, 208, 66, 20]], trees: [{ x: 262, y: 124 }, { x: 290, y: 178 }, { x: 208, y: 146 }],
    tips: ['Over the water if you are proud. Round it if you are hungry.', 'They have all been in the sand here, sir. They write another number.'],
  },
];
export const PAR = COURSE.reduce((sum, { par }) => sum + par, 0);
