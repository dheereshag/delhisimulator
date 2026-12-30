/** The physics of everything that glows: pure numbers, so that it can be tested and drawn by anybody. */
export interface Spark {
  x: number; y: number;
  vx: number; vy: number;
  age: number; life: number;
  color: number;
  /** Side of the square, 1 to 3. */
  size: number;
  /** Share of its speed the air leaves it after a second. */
  drag: number;
  gravity: number;
  /** Where the ground is, for sparks that can reach it. */
  floor?: number;
  twinkle?: boolean;
  /** Goes off again when it dies. */
  pops?: boolean;
}

export const FULL = 1100;

const TAU = Math.PI * 2;
const GOLD = 0xffc85a;
const WHITE = 0xfff4d8;

export type Shell = 'peony' | 'ring' | 'willow' | 'crackle' | 'heart' | 'palm';
export const SHELLS: readonly Shell[] = ['peony', 'ring', 'willow', 'crackle', 'heart', 'palm'];

type Roll = () => number;
type Shape = (i: number, count: number, roll: Roll) => { angle: number; speed: number };

const around: Shape = (_, __, roll) => ({ angle: roll() * TAU, speed: 92 * Math.sqrt(roll()) });
const SHAPES: Record<Shell, Shape> = {
  peony: around,
  crackle: around,
  willow: (_, __, roll) => ({ angle: roll() * TAU, speed: 30 + 58 * roll() }),
  ring: (i, count, roll) => ({ angle: i / count * TAU, speed: 78 + roll() * 6 }),
  palm: (i, _, roll) => ({ angle: Math.floor(i / 9) / 8 * TAU + 0.2, speed: 34 + i % 9 * 8 + roll() * 3 }),
  heart: (i, count) => {
    const t = i / count * TAU;
    const [x, y] = [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
    return { angle: Math.atan2(y, x), speed: Math.hypot(x, y) * 5 };
  },
};
const LOOKS: Record<Shell, { count: number; life: number; drag: number; gravity: number }> = {
  peony: { count: 150, life: 1.5, drag: 0.22, gravity: 34 }, ring: { count: 64, life: 1.3, drag: 0.2, gravity: 26 },
  willow: { count: 130, life: 2.9, drag: 0.2, gravity: 30 }, crackle: { count: 100, life: 1.1, drag: 0.2, gravity: 30 },
  heart: { count: 84, life: 1.6, drag: 0.16, gravity: 20 }, palm: { count: 72, life: 1.9, drag: 0.24, gravity: 42 },
};

/** One shell, opening. */
export function burst(shell: Shell, x: number, y: number, color: number, roll: Roll = Math.random, scale = 1): Spark[] {
  const { count, life, drag, gravity } = LOOKS[shell];
  const total = Math.round(count * Math.min(1, scale + 0.15));
  return Array.from({ length: total }, (_, i) => {
    const { angle, speed } = SHAPES[shell](i, total, roll);
    const golden = shell === 'willow' || shell === 'palm';
    return {
      x, y, vx: Math.cos(angle) * speed * scale * 1.65, vy: Math.sin(angle) * speed * scale * 1.65, age: 0, life: life * (0.75 + roll() * 0.45),
      color: golden ? (i % 5 ? GOLD : color) : i % 9 ? color : WHITE, size: i % 4 ? 2 : 3, drag, gravity, twinkle: golden || i % 4 === 0, pops: shell === 'crackle' && i % 3 === 0,
    };
  });
}

/** What a spark leaves behind when it goes off a second time. */
export function pop({ x, y }: Spark, roll: Roll = Math.random): Spark[] {
  return Array.from({ length: 4 }, () => {
    const angle = roll() * TAU;
    return { x, y, vx: Math.cos(angle) * 34, vy: Math.sin(angle) * 34, age: 0, life: 0.28 + roll() * 0.2, color: WHITE, size: 1, drag: 0.1, gravity: 20 };
  });
}

/** One spark from the mouth of a fountain that is burning `heat` (0 to 1) strongly. */
export function jet(x: number, y: number, heat: number, color: number, roll: Roll = Math.random): Spark {
  const lean = (roll() - 0.5) * 0.55;
  const speed = (70 + 75 * roll()) * (0.45 + 0.55 * heat);
  return { x, y: y - 9, vx: Math.sin(lean) * speed, vy: -Math.cos(lean) * speed, age: 0, life: 0.8 + roll() * 0.7, color: roll() < 0.18 ? WHITE : color, size: roll() < 0.55 ? 2 : 1, drag: 0.6, gravity: 130, floor: y + (roll() - 0.3) * 12 };
}

/** One from the rim of a wheel that has turned through `angle`. The ground is seen from above and from the front. */
export function rim(x: number, y: number, angle: number, color: number, roll: Roll = Math.random): Spark {
  const speed = 45 + roll() * 45;
  const out = angle + 1.2;
  return { x: x + Math.cos(angle) * 5, y: y + Math.sin(angle) * 2.5 - 2, vx: Math.cos(out) * speed, vy: Math.sin(out) * speed * 0.5, age: 0, life: 0.35 + roll() * 0.4, color: roll() < 0.15 ? WHITE : color, size: roll() < 0.5 ? 2 : 1, drag: 0.12, gravity: 0 };
}

/** What flies up out of a fire when something lands in it. */
export function ember(x: number, y: number, push: number, roll: Roll = Math.random): Spark {
  return { x: x + (roll() - 0.5) * 22, y: y - roll() * 14, vx: (roll() - 0.5) * 34 * push, vy: -(22 + roll() * 60) * push, age: 0, life: 0.9 + roll() * 1.5, color: roll() < 0.5 ? 0xffb03a : 0xff7a2a, size: roll() < 0.3 ? 2 : 1, drag: 0.5, gravity: -14, twinkle: true };
}

/** Powder or petals: they hang, drift and settle. */
export function puff(x: number, y: number, color: number, push = 1, roll: Roll = Math.random): Spark {
  const angle = roll() * TAU;
  const speed = 60 * roll() * push;
  return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.7 - 12, age: 0, life: 0.6 + roll() * 0.7, color, size: 1 + Math.floor(roll() * 3), drag: 0.08, gravity: 26 };
}

const BOUNCE = 0.35;

/** Moves one spark on. False once it has burnt out. */
export function fly(spark: Spark, dt: number): boolean {
  spark.age += dt;
  const slow = spark.drag ** dt;
  spark.vx *= slow;
  spark.vy = spark.vy * slow + spark.gravity * dt;
  spark.x += spark.vx * dt;
  spark.y += spark.vy * dt;
  if (spark.floor !== undefined && spark.y > spark.floor && spark.vy > 0) {
    spark.y = spark.floor;
    spark.vy *= -BOUNCE;
    spark.vx *= 0.6;
  }
  return spark.age < spark.life;
}

/** 1 while it is young, fading over the last part of its life, and never quite steady. */
export function shine({ age, life, twinkle }: Spark, roll: Roll = Math.random): number {
  const left = 1 - age / life;
  return Math.min(1, left * 2.2) * (twinkle && roll() < 0.35 ? 0.35 : 1);
}
