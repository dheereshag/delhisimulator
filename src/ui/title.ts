import { chooseSlot, deleteSave, loadGame, restoreState, SLOTS, type SaveGame } from '../game/save.ts';
import { roles } from '../game/careerState.ts';
import { onTerrace, SKYLINE, TERRACE_SPOT, TITLE, titleArt } from '../game/art/title.ts';
import { render, type Sprite } from '../game/art/pix.ts';
import { beginLife, figureOf, firstDraft, type Draft } from '../game/life/body.ts';
import { createInitialState } from '../game/simulation.ts';
import { openCreator } from './creator.ts';
import { button, el, rupees } from './dom.ts';

const HINTS = [
  'Cows have right of way. They also have left of way.',
  'A warm engine starts without kicking. A cold one wants an apology.',
  'Smog goes easy on you for two days. Then it learns your name.',
  'Rain makes roads slippery and chai better.',
  'Your mother can tell from your voice that you skipped lunch.',
  'Every festival falls on a Sunday. Nobody knows who arranged that.',
  'Friends give discounts. Also advice. Mostly advice.',
  'P opens the phone. Half your life is in there.',
  'The dog at the gate remembers biscuits.',
];

type Layers = Record<keyof typeof titleArt, HTMLCanvasElement>;

function drawn(sprite: Sprite): HTMLCanvasElement {
  const pix = render(sprite);
  const canvas = el('canvas');
  canvas.width = pix.w;
  canvas.height = pix.h;
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
  return canvas;
}

/** The player of the last life that was saved, or whoever the form would make of a player in a hurry. */
function resident(save: SaveGame | null): HTMLCanvasElement {
  return drawn(onTerrace(figureOf(save ? restoreState(save) : beginLife(createInitialState(), firstDraft()))));
}

function drawLayers(): Layers {
  return Object.fromEntries(Object.entries(titleArt).map(([name, sprite]) => [name, drawn(sprite)])) as Layers;
}

function drift(ctx: CanvasRenderingContext2D, layer: HTMLCanvasElement, offset: number, y: number): void {
  const x = -Math.round(offset % SKYLINE);
  ctx.drawImage(layer, x, y);
  if (x + SKYLINE < TITLE.w) ctx.drawImage(layer, x + SKYLINE, y);
}

function drawKites(ctx: CanvasRenderingContext2D, kites: HTMLCanvasElement, t: number): void {
  for (const [i, [x, y, speed]] of [[250, 46, 0.8], [392, 84, 1.1], [438, 34, 0.6]].entries()) {
    const kx = Math.round(x + 16 * Math.sin(t * speed + i * 2));
    const ky = Math.round(y + 9 * Math.sin(t * speed * 1.7 + i));
    ctx.strokeStyle = '#f7e3c088';
    ctx.beginPath();
    ctx.moveTo(kx + 6.5, ky + 13);
    ctx.quadraticCurveTo(kx - 30, ky + 90, x - 90, 215);
    ctx.stroke();
    ctx.drawImage(kites, i * 13, 0, 13, 16, kx, ky, 13, 16);
  }
}

function drawBirds(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.fillStyle = '#3a2140';
  for (let i = 0; i < 9; i++) {
    const x = Math.round((t * 17 + i * 13 + (i % 3) * 9) % (TITLE.w + 260) - 60);
    const y = Math.round(92 + (i % 4) * 7 + 5 * Math.sin(t * 0.7 + i));
    const up = Math.sin(t * 9 + i * 1.3) > 0 ? 1 : 0;
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(x - 2, y - up, 2, 1);
    ctx.fillRect(x + 1, y - up, 2, 1);
  }
}

function paintScene(ctx: CanvasRenderingContext2D, layers: Layers, hero: HTMLCanvasElement | null, t: number): void {
  ctx.drawImage(layers.sky, 0, 0);
  drift(ctx, layers.far, t * 1.6, 96);
  ctx.fillStyle = '#f0a05a2e';
  ctx.fillRect(0, 168, TITLE.w, 60);
  drawBirds(ctx, t);
  drift(ctx, layers.near, t * 4, 146);
  const line = 183;
  ctx.drawImage(layers.train, Math.round((t * 62) % 1400) - 220, line - 15);
  ctx.drawImage(layers.viaduct, 0, line);
  ctx.fillStyle = '#e88f5a22';
  for (let i = 0; i < 4; i++) ctx.fillRect(Math.round((t * (5 + i * 3) + i * 170) % (TITLE.w + 260)) - 260, 150 + i * 14, 240, 7);
  drawKites(ctx, layers.kite, t);
  ctx.drawImage(layers.terrace, 0, TITLE.h - 62);
  if (hero) ctx.drawImage(hero, TERRACE_SPOT.x, TITLE.h - 62 + TERRACE_SPOT.y);
  ctx.drawImage(layers.bulbs, 0, 0);
}

/** Covers the window at a whole-number scale, so the pixels stay square. */
function fit(canvas: HTMLCanvasElement): void {
  const scale = Math.max(1, Math.ceil(Math.max(innerWidth / TITLE.w, innerHeight / TITLE.h)));
  canvas.style.width = TITLE.w * scale + 'px';
  canvas.style.height = TITLE.h * scale + 'px';
}

/** Keeps the evening going. `meet` puts somebody on the terrace. */
function animate(canvas: HTMLCanvasElement): { stop: () => void; meet: (save: SaveGame | null) => void } {
  const layers = drawLayers();
  const ctx = canvas.getContext('2d')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0;
  let hero: HTMLCanvasElement | null = null;
  const step = (now: number): void => {
    paintScene(ctx, layers, hero, still ? 12 : now / 1000 + 12);
    if (!still) frame = requestAnimationFrame(step);
  };
  const resize = (): void => fit(canvas);
  addEventListener('resize', resize);
  resize();
  step(performance.now());
  return {
    stop: () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', resize);
    },
    meet: save => {
      hero = resident(save);
      if (still) step(0);
    },
  };
}

function describe(save: SaveGame): string {
  const { day, balanceInr, career, life } = save;
  const { deliveries } = life.stats;
  return `Day ${day} · ${rupees(balanceInr)} · ${roles[career.rank]}${deliveries ? ` · ${deliveries} deliveries` : ''}`;
}

/** Asks twice before throwing a life away. */
function eraseButton(index: number, redraw: () => void): HTMLButtonElement {
  let sure = false;
  const erase = button('Erase', () => {
    if (sure) return void deleteSave(index).then(redraw);
    sure = true;
    erase.textContent = 'Really?';
  });
  return erase;
}

/** Where the game goes on: from a save, or from the form he filled in when he moved in. */
export interface Start { save: SaveGame | null; draft: Draft | null }

/** Shows the title until a life is chosen. */
export async function showTitle(): Promise<Start> {
  const canvas = el('canvas', 'absolute bottom-0 left-1/2 max-w-none -translate-x-1/2 [image-rendering:pixelated]');
  canvas.width = TITLE.w;
  canvas.height = TITLE.h;
  const logo = el('canvas', 'title-logo');
  const slots = el('div', 'grid gap-1.5');
  const hint = el('p', 'rounded-lg bg-black/45 px-3 py-1.5 text-[11px] text-white/90', HINTS[Math.floor(Math.random() * HINTS.length)]);
  const screen = el('section', 'title-screen', canvas, el('div', 'title-menu', logo, slots, hint));
  screen.setAttribute('aria-label', 'Delhi Simulator');
  document.body.append(screen);
  const { stop, meet } = animate(canvas);
  drawLogo(logo);
  const start = await chooseLife(slots, meet);
  screen.classList.add('leaving');
  hint.textContent = 'Setting the alarm…';
  // The city takes a moment to draw. The title covers it until then, unless the door of his new room does.
  setTimeout(() => { stop(); screen.remove(); }, start.draft ? 0 : 900);
  return start;
}

function drawLogo(canvas: HTMLCanvasElement): void {
  const pix = render(titleArt.logo);
  canvas.width = pix.w;
  canvas.height = pix.h;
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
}

function chooseLife(slots: HTMLElement, meet: (save: SaveGame | null) => void): Promise<Start> {
  return new Promise((done) => {
    const draw = async (): Promise<void> => {
      const saves = await Promise.all(SLOTS.map((_, index) => loadGame(index)));
      const latest = Math.max(0, saves.findIndex(Boolean));
      meet(saves[latest]);
      const start = async (index: number): Promise<void> => {
        const draft = saves[index] ? null : await openCreator();
        if (!saves[index] && !draft) return slots.querySelectorAll('div')[index].querySelector('button')?.focus();
        chooseSlot(index);
        done({ save: saves[index], draft });
      };
      slots.replaceChildren(...saves.map((save, index) => slotRow(save, index, index === latest, () => void start(index), draw)));
      slots.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    };
    void draw();
  });
}

function slotRow(save: SaveGame | null, index: number, primary: boolean, start: () => void, redraw: () => void): HTMLElement {
  const label = el('span', 'grid', el('b', 'text-sm', save ? `Continue as ${save.life.body.name}` : index ? 'Another life' : 'Start a new life'),
    el('span', 'text-[11px] font-normal', save ? describe(save) : index ? `Kept in place ${index + 1}, beside the others` : 'One room, one scooter, ₹6,000'));
  return el('div', 'flex items-stretch gap-1.5', button(label, start, { primary, className: 'flex-1 py-1.5' }), save && eraseButton(index, redraw));
}
