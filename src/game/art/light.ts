import { balconyWindows } from './shops.ts';

type Brush = CanvasRenderingContext2D;
export interface Scenery { name: string; x: number; y: number }

function pool(c: Brush, x: number, y: number, w: number, h: number, color: string): void {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const light = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  c.fillStyle = light;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

export function tailLamp(c: Brush): void {
  pool(c, 8, 5, 8, 5, '#ff1721cc');
  c.fillStyle = '#ff4c22';
  c.fillRect(7, 4, 2, 3);
}

export function headlamp(c: Brush): void {
  for (let x = 0; x < 76; x++) {
    const radius = Math.round(1 + x * 0.19);
    const power = 1 - x / 76;
    c.globalAlpha = 0.54 * power * power;
    c.fillStyle = '#fff2bc';
    c.fillRect(x, 16 - radius, 1, radius * 2);
    c.fillStyle = '#fff7de';
    c.fillRect(x, 16 - radius / 2, 1, radius);
  }
  c.globalAlpha = 1;
  pool(c, 26, 19, 26, 5, '#ffbf6166');
  pool(c, 3, 16, 5, 5, '#fffedb');
}

function downlight(c: Brush, x: number, y: number, length: number, color: string): void {
  for (let i = 0; i < length; i++) {
    const radius = 3 + Math.round(i * 0.42);
    c.globalAlpha = 0.08 + 0.24 * (1 - i / length) ** 3;
    c.fillStyle = color;
    c.fillRect(x - radius, y + i, radius * 2, 1);
  }
  c.globalAlpha = 1;
  c.fillRect(x - 4, y, 8, 1);
  pool(c, x, y, 15, 5, color);
  pool(c, x, y + length, length * 0.6, 10, color + '77');
}

function reflection(c: Brush, x: number, y: number, color: string): void {
  pool(c, x, y, 21, 33, color + '36');
  c.fillStyle = color;
  for (let i = 0; i < 31; i++) {
    const n = Math.sin(i * 79 + x);
    c.globalAlpha = (1 - i / 31) * 0.34;
    c.fillRect(x + Math.round(n * 8) - 4, y + i, 3 + i * 17 % 11, 1);
  }
  c.globalAlpha = 1;
}

export function nightStreet(c: Brush, props: Scenery[]): void {
  // The light strip covers y=96..447 in world space.
  c.translate(0, -96);
  for (const { name, x, y } of props) {
    if (name === 'street-light') {
      downlight(c, x + 5, y - 67, 72, '#ffce86');
      reflection(c, x + 6, 340, '#ffab54');
    }
    for (const pane of balconyWindows(name)) {
      const left = x + pane.x;
      const top = y + pane.y;
      const color = (x / 8 + top / 2) % 4 ? '#ffab43' : '#61d7ef';
      pool(c, left + 8, top + 6, 24, 18, color + '77');
      c.fillStyle = color + '88';
      for (let j = 0; j < 5; j++) c.fillRect(left + j * 3, top, 2, 12);
    }
  }
  for (const x of [1025, 1065, 1105]) downlight(c, x, 252, 36, '#94e8ff');
  for (const x of [1040, 1088]) reflection(c, x, 293, '#66cfff');
  pool(c, 1064, 241, 74, 10, '#ff534888');
  pool(c, 1896, 295, 46, 24, '#54d8ff99');
}

export function streetShadows(c: Brush, props: Scenery[], source: (key: string) => HTMLCanvasElement): void {
  c.imageSmoothingEnabled = false;
  for (const { name, x, y } of props) {
    if (!['tree', 'street-light', 'power-pole', 'bus-stop', 'tea-stall', 'veg-cart', 'trash-bin', 'bench'].includes(name)) continue;
    const sprite = source(name);
    // Project each silhouette from its feet toward the near curb.
    c.setTransform(1, 0, 0.64, -0.34, x - sprite.width / 2, y - 240);
    c.drawImage(sprite, 0, -sprite.height);
  }
  c.resetTransform();
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = '#201739';
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
}

export function vignette(c: Brush): void {
  c.scale(c.canvas.width, c.canvas.height);
  const shade = c.createRadialGradient(0.5, 0.52, 0.23, 0.5, 0.52, 0.75);
  shade.addColorStop(0, '#140e2c00');
  shade.addColorStop(0.6, '#1b112c12');
  shade.addColorStop(1, '#150c296b');
  c.fillStyle = shade;
  c.fillRect(0, 0, 1, 1);
}

export function sunset(c: Brush): void {
  const { width, height } = c.canvas;
  const sky = c.createLinearGradient(0, 0, width * 0.25, height);
  sky.addColorStop(0, '#ffab55a6');
  sky.addColorStop(0.45, '#ff73374a');
  sky.addColorStop(0.78, '#81296926');
  sky.addColorStop(1, '#30135b4f');
  c.fillStyle = sky;
  c.fillRect(0, 0, width, height);
  c.transform(1, 0, 0.65, 1, 0, 0);
  for (const x of [-54, -37, 22, 28, 60, 139]) {
    const shaft = c.createLinearGradient(x, 0, x, height);
    shaft.addColorStop(0, '#ffed9e45');
    shaft.addColorStop(1, '#ffb25c00');
    c.fillStyle = shaft;
    c.fillRect(x, 0, x % 2 ? 15 : 4, height);
  }
}
