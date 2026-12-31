/** x to our right, y down, z towards us, in pixels of the large figure. The floor is at y 0. */
export interface Vec { x: number; y: number; z: number }

export const vec = (x: number, y = 0, z = 0): Vec => ({ x, y, z });
export const add = (a: Vec, b: Vec, times = 1): Vec => ({ x: a.x + b.x * times, y: a.y + b.y * times, z: a.z + b.z * times });
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const scale = (a: Vec, times: number): Vec => ({ x: a.x * times, y: a.y * times, z: a.z * times });
export const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: Vec, b: Vec): Vec => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const length = (a: Vec): number => Math.hypot(a.x, a.y, a.z);
export const unit = (a: Vec): Vec => scale(a, 1 / (length(a) || 1));
export const mid = (a: Vec, b: Vec, share = 0.5): Vec => add(a, sub(b, a), share);

/** Turns a point about the x axis: positive leans what stands up towards us. */
export function tip({ x, y, z }: Vec, angle: number): Vec {
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  return { x, y: y * c + z * s, z: z * c - y * s };
}

/** Where the joint between two bones is, when they start at `from`, reach for `to` and bend towards `pole`. */
export function bend(from: Vec, to: Vec, upper: number, lower: number, pole: Vec): { joint: Vec; end: Vec } {
  const way = sub(to, from);
  const far = Math.max(Math.abs(upper - lower) + 0.01, Math.min(length(way), (upper + lower) * 0.999));
  const axis = unit(way);
  const out = unit(sub(pole, scale(axis, dot(pole, axis))));
  const along = (upper ** 2 - lower ** 2 + far ** 2) / (2 * far);
  const off = Math.sqrt(Math.max(0, upper ** 2 - along ** 2));
  return { joint: add(add(from, axis, along), out, off), end: add(from, axis, far) };
}
