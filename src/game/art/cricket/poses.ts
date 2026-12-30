/** A point on the body: right of the feet, and up from the ground. 1 is the height of a grown man. */
export type Spot = readonly [x: number, y: number];
export type View = 'front' | 'back' | 'side';

/** Where the joints that matter are. Elbows and knees follow from these. Pairs are far limb first, near limb second. */
export interface Pose {
  view: View;
  /** Where he looks, when that is not where his chest points. */
  gaze?: View;
  hip: Spot;
  neck: Spot;
  /** Moves the head away from its place on top of the neck. */
  nod?: Spot;
  hands: readonly [Spot, Spot];
  feet: readonly [Spot, Spot];
  /** Which way elbows and knees bend, -1 to 1. */
  elbows?: readonly [number, number];
  knees?: readonly [number, number];
  /** Degrees clockwise from straight up, and how much of the blade can be seen. */
  bat?: readonly [angle: number, length: number];
  /** Arms are drawn behind the body. */
  tucked?: boolean;
}

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mixSpot = (a: Spot, b: Spot, t: number): Spot => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const mixPair = (a: readonly [Spot, Spot], b: readonly [Spot, Spot], t: number): readonly [Spot, Spot] => [mixSpot(a[0], b[0], t), mixSpot(a[1], b[1], t)];

/** A pose between two others. What cannot be mixed comes from the nearer one. */
export function between(a: Pose, b: Pose, t: number): Pose {
  const near = t < 0.5 ? a : b;
  return {
    ...near,
    hip: mixSpot(a.hip, b.hip, t),
    neck: mixSpot(a.neck, b.neck, t),
    nod: mixSpot(a.nod ?? [0, 0], b.nod ?? [0, 0], t),
    hands: mixPair(a.hands, b.hands, t),
    feet: mixPair(a.feet, b.feet, t),
    bat: a.bat && b.bat ? [mix(a.bat[0], b.bat[0], t), mix(a.bat[1], b.bat[1], t)] : near.bat,
  };
}

/** Key poses with the frames it takes to reach each from the one before. */
function through(first: Pose, ...keys: ReadonlyArray<readonly [Pose, number]>): Pose[] {
  const out = [first];
  let from = first;
  for (const [to, frames] of keys) {
    for (let i = 1; i <= frames; i++) out.push(between(from, to, i / frames));
    from = to;
  }
  return out;
}

const TAU = Math.PI * 2;
const RUN_FRAMES = 6;

/** Running, seen from any side. */
function run(view: View, bat = false): Pose[] {
  return Array.from({ length: RUN_FRAMES }, (_, i) => {
    const phase = i / RUN_FRAMES * TAU;
    const swing = Math.sin(phase);
    const bob = 0.02 * Math.abs(Math.cos(phase));
    return view === 'side' ? sideStride(swing, Math.cos(phase), bob, bat) : frontStride(view, swing, bob, bat);
  });
}

function sideStride(swing: number, lift: number, bob: number, bat: boolean): Pose {
  return {
    view: 'side', hip: [0, 0.4 + bob], neck: [0.07, 0.73 + bob],
    feet: [[swing * 0.24, 0.02 + Math.max(0, lift) * 0.14], [-swing * 0.24, 0.02 + Math.max(0, -lift) * 0.14]],
    hands: [[0.06 - swing * 0.17, 0.5 + bob], [0.06 + swing * 0.17, 0.5 + bob]],
    elbows: [-1, -1], knees: [1, 1],
    ...(bat && { bat: [100, 0.9] as const }),
  };
}

function frontStride(view: View, swing: number, bob: number, bat: boolean): Pose {
  const facing = view === 'back' ? -1 : 1;
  return {
    view, hip: [0, 0.4 + bob], neck: [0, 0.73 + bob], nod: [0, facing > 0 ? -0.01 : 0],
    feet: [[-0.09, 0.02 + Math.max(0, swing) * 0.15], [0.09, 0.02 + Math.max(0, -swing) * 0.15]],
    hands: [[-0.21, 0.5 - swing * 0.09], [0.21, 0.5 + swing * 0.09]],
    elbows: [-0.7, 0.7], knees: [0, 0], tucked: view === 'back',
    ...(bat && { bat: [view === 'back' ? 60 : 45, 0.75] as const }),
  };
}

// --- With the bat. The camera stands behind him, so he faces right and looks away. ---

const STANCE: Pose = {
  view: 'side', gaze: 'back', hip: [-0.05, 0.37], neck: [0.03, 0.68], nod: [0.02, -0.01],
  feet: [[0.09, 0.09], [-0.09, 0.01]], hands: [[0.17, 0.42], [0.15, 0.39]], elbows: [-0.6, -0.6], knees: [1, 1], bat: [166, 1],
};
const TAP: Pose = { ...STANCE, hip: [-0.05, 0.36], neck: [0.04, 0.67], hands: [[0.17, 0.46], [0.15, 0.43]], bat: [150, 1] };
const BACKLIFT: Pose = {
  view: 'side', gaze: 'back', hip: [-0.08, 0.38], neck: [0, 0.71], nod: [0.03, 0],
  feet: [[0.11, 0.11], [-0.12, 0.01]], hands: [[0.13, 0.62], [0.09, 0.6]], elbows: [-0.7, -1], knees: [1, 1], bat: [22, 1],
};
const DOWN: Pose = {
  view: 'side', gaze: 'back', hip: [0, 0.36], neck: [0.09, 0.68], nod: [0.02, -0.02],
  feet: [[0.15, 0.15], [-0.14, 0.01]], hands: [[0.24, 0.44], [0.21, 0.42]], elbows: [-0.5, -0.6], knees: [1, 0.6], bat: [172, 1],
};
const DRIVE_END: Pose = {
  view: 'side', gaze: 'back', hip: [0.02, 0.38], neck: [0.08, 0.72],
  feet: [[0.15, 0.15], [-0.14, 0.02]], hands: [[0.16, 0.74], [0.12, 0.72]], elbows: [1, 1], knees: [1, 0.4], bat: [18, 0.75],
};
const LOFT_END: Pose = {
  view: 'side', gaze: 'back', hip: [0.02, 0.4], neck: [0.01, 0.74], nod: [0.01, 0.02],
  feet: [[0.14, 0.13], [-0.13, 0.03]], hands: [[0.03, 0.9], [-0.01, 0.88]], elbows: [1, 1], knees: [1, 0.4], bat: [-62, 1],
};
const HEAVE: Pose = {
  view: 'side', gaze: 'back', hip: [0.02, 0.36], neck: [0.05, 0.69],
  feet: [[0.17, 0.12], [-0.17, 0.01]], hands: [[0.27, 0.45], [0.24, 0.43]], elbows: [-0.3, -0.4], knees: [1, 1], bat: [142, 1.05],
};
const HEAVE_END: Pose = {
  view: 'back', hip: [0, 0.4], neck: [-0.03, 0.74], nod: [-0.02, 0.02],
  feet: [[0.14, 0.12], [-0.15, 0.02]], hands: [[-0.17, 0.86], [-0.2, 0.83]], elbows: [1, 1], knees: [0.5, -0.5], bat: [-98, 1.05],
};
const PULL: Pose = {
  view: 'back', hip: [-0.02, 0.38], neck: [-0.03, 0.72],
  feet: [[0.12, 0.09], [-0.13, 0.01]], hands: [[0.17, 0.62], [0.14, 0.59]], elbows: [-0.4, -0.4], knees: [0.4, -0.4], bat: [88, 1.05],
};
const PULL_END: Pose = {
  view: 'back', hip: [0, 0.39], neck: [-0.05, 0.73], nod: [-0.03, 0],
  feet: [[0.13, 0.08], [-0.14, 0.02]], hands: [[-0.23, 0.72], [-0.25, 0.68]], elbows: [1, 0.6], knees: [0.4, -0.4], bat: [-104, 1.05],
};
const CUT: Pose = {
  view: 'side', gaze: 'back', hip: [-0.06, 0.37], neck: [-0.02, 0.7],
  feet: [[0.08, 0.1], [-0.13, 0.01]], hands: [[0.24, 0.58], [0.2, 0.56]], elbows: [-0.3, -0.3], knees: [1, 1], bat: [96, 1.05],
};
const CUT_END: Pose = {
  view: 'side', gaze: 'side', hip: [-0.05, 0.38], neck: [0.02, 0.71],
  feet: [[0.1, 0.1], [-0.13, 0.01]], hands: [[0.27, 0.72], [0.24, 0.7]], elbows: [0.8, 0.8], knees: [1, 1], bat: [36, 0.9],
};
const BLOCK: Pose = {
  view: 'side', gaze: 'back', hip: [0, 0.35], neck: [0.12, 0.65], nod: [0.03, -0.03],
  feet: [[0.17, 0.16], [-0.13, 0.01]], hands: [[0.24, 0.5], [0.22, 0.46]], elbows: [0.9, 0.9], knees: [1, 0.8], bat: [186, 0.95],
};
const BEATEN: Pose = {
  view: 'back', hip: [0, 0.38], neck: [0, 0.7], nod: [0.02, -0.05],
  feet: [[0.09, 0.03], [-0.09, 0.01]], hands: [[0.17, 0.36], [-0.17, 0.37]], elbows: [0.5, -0.5], knees: [0, 0], bat: [168, 0.95],
};
const RAISE: Pose = {
  view: 'front', hip: [0, 0.4], neck: [0, 0.74],
  feet: [[-0.1, 0.02], [0.1, 0.02]], hands: [[-0.2, 0.52], [0.16, 0.98]], elbows: [-0.8, 0.4], knees: [0, 0], bat: [14, 1],
};

/** Strokes begin with the bat up; frame CONTACT is the one that meets the ball. */
export const CONTACT = 3;
const stroke = (hit: Pose, end: Pose, settle = 4): Pose[] => through(BACKLIFT, [hit, CONTACT], [end, settle]);

// --- With the ball and in the field ---

const READY: Pose = {
  view: 'front', hip: [0, 0.35], neck: [0, 0.62], nod: [0, -0.02],
  feet: [[-0.14, 0.01], [0.14, 0.01]], hands: [[-0.12, 0.29], [0.12, 0.29]], elbows: [-1, 1], knees: [-0.6, 0.6],
};
const STAND: Pose = {
  view: 'front', hip: [0, 0.4], neck: [0, 0.73],
  feet: [[-0.08, 0.01], [0.08, 0.01]], hands: [[-0.17, 0.4], [0.17, 0.4]], elbows: [-0.3, 0.3], knees: [0, 0],
};
const AKIMBO: Pose = { ...STAND, hands: [[-0.12, 0.43], [0.12, 0.43]], elbows: [-1, 1] };
const GATHER: Pose = {
  view: 'front', hip: [0.02, 0.42], neck: [0, 0.76],
  feet: [[-0.07, 0.12], [0.1, 0.02]], hands: [[-0.09, 0.62], [0.05, 0.6]], elbows: [-1, 1], knees: [-0.7, 0.2],
};
const COIL: Pose = {
  view: 'front', hip: [0.02, 0.41], neck: [0.04, 0.74], nod: [-0.03, 0],
  feet: [[-0.13, 0.2], [0.1, 0.02]], hands: [[-0.16, 0.95], [0.24, 0.46]], elbows: [-0.5, 0.3], knees: [-1, 0.2],
};
const RELEASE: Pose = {
  view: 'front', hip: [0.02, 0.37], neck: [-0.06, 0.69], nod: [-0.06, -0.01],
  feet: [[-0.03, 0.0], [0.12, 0.09]], hands: [[-0.24, 0.42], [0.27, 1.02]], elbows: [-0.8, 0], knees: [0, 0.6],
};
const FOLLOW: Pose = {
  view: 'front', hip: [0.02, 0.36], neck: [-0.08, 0.6], nod: [-0.03, -0.04],
  feet: [[-0.06, 0.0], [0.14, 0.12]], hands: [[0.16, 0.56], [-0.2, 0.24]], elbows: [0.6, 0], knees: [0, 0.6],
};
const LOB: Pose = { ...STAND, hip: [0, 0.38], neck: [0, 0.7], hands: [[-0.18, 0.45], [0.1, 0.3]], feet: [[-0.06, 0.0], [0.1, 0.06]] };
const LOB_END: Pose = { ...LOB, hands: [[-0.2, 0.45], [0.12, 0.82]], elbows: [-0.5, 0.4] };
const PICK: Pose = {
  view: 'side', hip: [-0.06, 0.32], neck: [0.14, 0.47], nod: [0.05, -0.05],
  feet: [[0.1, 0.01], [-0.12, 0.01]], hands: [[0.2, 0.09], [0.24, 0.06]], elbows: [0, 0], knees: [1, 0.8],
};
const WIND_UP: Pose = {
  view: 'side', hip: [-0.05, 0.39], neck: [-0.05, 0.72], nod: [0.03, 0],
  feet: [[0.14, 0.08], [-0.12, 0.01]], hands: [[0.17, 0.72], [-0.24, 0.8]], elbows: [0.4, -0.8], knees: [1, 0.4],
};
const LET_GO: Pose = {
  view: 'side', hip: [0.04, 0.38], neck: [0.12, 0.69], nod: [0.03, -0.01],
  feet: [[0.17, 0.01], [-0.13, 0.05]], hands: [[-0.06, 0.5], [0.35, 0.72]], elbows: [-0.7, 0], knees: [1, 0.3],
};
const LEAP: Pose = {
  view: 'side', hip: [0.02, 0.25], neck: [0.3, 0.38], nod: [0.1, 0.0],
  feet: [[-0.28, 0.24], [-0.24, 0.12]], hands: [[0.62, 0.42], [0.6, 0.34]], elbows: [0, 0], knees: [0.3, 0.3],
};
const SPRAWL: Pose = {
  view: 'side', hip: [0.05, 0.1], neck: [0.34, 0.14], nod: [0.12, 0.02],
  feet: [[-0.3, 0.08], [-0.28, 0.05]], hands: [[0.66, 0.11], [0.62, 0.07]], elbows: [0, 0], knees: [0.2, 0.2],
};
const REACH: Pose = {
  view: 'front', hip: [0, 0.41], neck: [0, 0.74], nod: [0, 0.02],
  feet: [[-0.09, 0.02], [0.09, 0.02]], hands: [[-0.13, 1.06], [0.13, 1.06]], elbows: [-0.6, 0.6], knees: [0, 0],
};
const CUP: Pose = {
  view: 'front', hip: [0, 0.37], neck: [0, 0.67], nod: [0, -0.02],
  feet: [[-0.13, 0.01], [0.13, 0.01]], hands: [[-0.05, 0.45], [0.05, 0.45]], elbows: [-0.9, 0.9], knees: [-0.5, 0.5],
};
const JOY: Pose = {
  view: 'front', hip: [0, 0.4], neck: [0, 0.74],
  feet: [[-0.12, 0.0], [0.12, 0.0]], hands: [[-0.35, 0.95], [0.35, 0.95]], elbows: [-0.3, 0.3], knees: [-0.3, 0.3],
};
const JOY_UP: Pose = { ...JOY, hip: [0, 0.5], neck: [0, 0.84], feet: [[-0.12, 0.14], [0.12, 0.17]], hands: [[-0.32, 1.12], [0.32, 1.12]] };
const DESPAIR: Pose = {
  view: 'front', hip: [0, 0.4], neck: [0, 0.71], nod: [0, -0.03],
  feet: [[-0.09, 0.01], [0.09, 0.01]], hands: [[-0.14, 0.92], [0.14, 0.92]], elbows: [-1, 1], knees: [0, 0],
};
const APPEAL: Pose = {
  view: 'front', hip: [0, 0.33], neck: [0, 0.63], nod: [0, 0.01],
  feet: [[-0.16, 0.0], [0.16, 0.0]], hands: [[-0.26, 0.84], [0.26, 0.84]], elbows: [-0.5, 0.5], knees: [-0.8, 0.8],
};
const POINT: Pose = { ...STAND, hands: [[-0.17, 0.4], [0.22, 0.98]], elbows: [-0.3, 0.2] };
const CLAP: Pose = { ...STAND, hands: [[-0.04, 0.6], [0.05, 0.6]], elbows: [-0.6, 0.6] };
const CLAP_OPEN: Pose = { ...STAND, hands: [[-0.14, 0.62], [0.14, 0.62]], elbows: [-0.5, 0.5] };
const AWAY: Pose = { ...STAND, view: 'back', tucked: true };

const flip = (pose: Pose): Pose => ({ ...pose, view: 'back', tucked: true });

/** Every movement, frame by frame. */
export const ACTS = {
  stance: [STANCE, TAP],
  backlift: through(STANCE, [BACKLIFT, 3]),
  drive: stroke(DOWN, DRIVE_END),
  loft: stroke(DOWN, LOFT_END),
  heave: stroke(HEAVE, HEAVE_END, 5),
  pull: stroke(PULL, PULL_END),
  cut: stroke(CUT, CUT_END),
  block: through(BACKLIFT, [BLOCK, CONTACT], [BLOCK, 1]),
  beaten: through(DOWN, [BEATEN, 2]),
  raise: through(STAND, [RAISE, 2]),
  batAway: run('back', true),
  batToward: run('front', true),
  batIdle: [{ ...AKIMBO, hands: [[-0.12, 0.43], [0.18, 0.4]], bat: [172, 0.95] }, { ...STAND, hands: [[-0.17, 0.4], [0.18, 0.41]], bat: [168, 0.95] }] as Pose[],

  ready: [READY, { ...READY, hip: [0, 0.36], neck: [0, 0.63] }] as Pose[],
  stand: [STAND, AKIMBO],
  watch: [AWAY, { ...AWAY, hands: [[-0.12, 0.43], [0.12, 0.43]], elbows: [-1, 1] }] as Pose[],
  toward: run('front'),
  away: run('back'),
  side: run('side'),
  bowl: through(GATHER, [COIL, 2], [RELEASE, 2], [FOLLOW, 2]),
  lob: through(LOB, [LOB_END, 3]),
  pick: through(READY, [PICK, 2]),
  throw: through(WIND_UP, [LET_GO, 2]),
  dive: through(LEAP, [SPRAWL, 2]),
  reach: [REACH, { ...REACH, hands: [[-0.12, 1], [0.12, 1]] }] as Pose[],
  cup: [CUP, { ...CUP, hands: [[-0.04, 0.5], [0.04, 0.5]] }] as Pose[],
  joy: [JOY, JOY_UP],
  joyAway: [flip(JOY), flip(JOY_UP)],
  despair: [DESPAIR, { ...DESPAIR, neck: [0, 0.7], nod: [0.02, -0.04] }] as Pose[],
  appeal: [APPEAL, { ...APPEAL, hip: [0, 0.35], neck: [0, 0.65] }] as Pose[],
  point: [STAND, POINT],
  clap: [CLAP, CLAP_OPEN],
} satisfies Record<string, Pose[]>;

export type Act = keyof typeof ACTS;
/** The bowling frame in which the ball leaves the hand. */
export const LETS_GO = 4;
