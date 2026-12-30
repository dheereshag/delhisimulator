/**
 * Plays the game in a headless browser with its own empty save, and takes pictures.
 *
 *   node scripts/play.ts scenario.js [output folder]
 *
 * The scenario is the body of an async function with these in scope:
 *   run(js)            evaluates an expression in the page and returns its JSON value; `scene` and `world` are defined there
 *   shot(name, scale?) writes <folder>/<name>.png
 *   key(code, ms?)     holds a key, by KeyboardEvent.code such as 'KeyD', 'Space' or 'ArrowLeft'
 *   down(code) up(code) click(x, y) move(x, y) size(w, h) wait(ms) reload(title?) log(...)
 *   go(x, y, minute?)  wakes him up and puts him somewhere at a time of day
 *   open(path)         goes to any page of the same server
 *   heap()             MB of JavaScript memory still in use after a clean-up
 *
 * To play a finished build, name its folder in BUILT. Nothing is opened then until the scenario calls reload() or
 * open(). `scene` and `world` need a build made for it:
 *   pnpm exec vite build --mode playtest --outDir <folder> && BUILT=<folder> node scripts/play.ts scenario.js
 *
 * Errors and warnings from the page are printed, and an error makes the exit code 1.
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer, preview } from 'vite';

const [file, out = '.'] = process.argv.slice(2);
if (!file) throw Error('Usage: node scripts/play.ts <scenario.js> [output folder]');
const wait = (ms: number): Promise<void> => new Promise(done => setTimeout(done, ms));

const running = (pid: number): boolean => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};

const command = (pid: string): string => {
  try {
    return execFileSync('ps', ['-o', 'command=', '-p', pid], { encoding: 'utf8' });
  } catch {
    return '';
  }
};

/** Clears up after a run that was killed before it could: its browser, its profile and its ticket. */
function bury(ticket: string): void {
  const [browser, profile] = readFileSync(ticket, 'utf8').split('\n');
  if (profile) {
    if (command(browser).includes(profile)) process.kill(Number(browser), 'SIGKILL');
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
  rmSync(ticket, { force: true });
}

/** Two games at once are enough for one computer. Waits for a turn, but not forever, and returns the ticket. */
async function takeTurn(limit = 2, patience = 20_000): Promise<string> {
  const queue = join(tmpdir(), 'delhi-play-queue');
  mkdirSync(queue, { recursive: true });
  for (const start = Date.now(); Date.now() - start < patience; await wait(500)) {
    const others = readdirSync(queue);
    const gone = others.filter(pid => !running(Number(pid)));
    for (const pid of gone) bury(join(queue, pid));
    if (others.length - gone.length < limit) break;
  }
  const ticket = join(queue, String(process.pid));
  writeFileSync(ticket, '');
  return ticket;
}

function browserPath(): string {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  const shells = readdirSync(cache).filter(name => name.startsWith('chromium_headless_shell')).sort();
  const folder = join(cache, shells.at(-1)!);
  const inner = readdirSync(folder).find(name => name.startsWith('chrome'))!;
  const binary = readdirSync(join(folder, inner)).find(name => /^(chrome-)?headless[-_]shell$/.test(name))!;
  return join(folder, inner, binary);
}

async function openBrowser(profile: string): Promise<{ browser: ChildProcess; port: number }> {
  const browser = spawn(browserPath(), ['--remote-debugging-port=0', '--user-data-dir=' + profile, '--use-angle=metal', '--enable-gpu',
    '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 100; i++) {
    await wait(100);
    try {
      return { browser, port: Number(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]) };
    } catch { /* still starting */ }
  }
  throw Error('The browser did not start');
}

type Params = Record<string, unknown>;

/** Speaks the DevTools protocol to one tab. */
class Tab {
  errors = 0;
  private next = 1;
  private readonly waiting = new Map<number, (message: { result?: Params; error?: { message: string } }) => void>();
  private readonly socket: WebSocket;
  private constructor(socket: WebSocket) {
    this.socket = socket;
    socket.onmessage = ({ data }) => this.receive(JSON.parse(data as string));
  }

  static async open(port: number): Promise<Tab> {
    const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json() as { type: string; webSocketDebuggerUrl: string }[];
    const socket = new WebSocket(pages.find(({ type }) => type === 'page')!.webSocketDebuggerUrl);
    await new Promise(done => { socket.onopen = done; });
    const tab = new Tab(socket);
    for (const domain of ['Page', 'Runtime', 'Log']) await tab.send(domain + '.enable');
    return tab;
  }

  send(method: string, params: Params = {}): Promise<Params> {
    const id = this.next++;
    return new Promise((done, fail) => {
      this.waiting.set(id, ({ result, error }) => error ? fail(Error(method + ': ' + error.message)) : done(result!));
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  private receive(message: { id?: number; method?: string; params?: any; result?: Params; error?: { message: string } }): void {
    if (message.id) {
      this.waiting.get(message.id)?.(message);
      this.waiting.delete(message.id);
    } else if (message.method === 'Runtime.exceptionThrown') {
      this.errors++;
      const { exceptionDetails: { exception, text } } = message.params;
      console.log('[page error]', exception?.description ?? text);
    } else if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
      if (message.params.type === 'error') this.errors++;
      console.log(`[page ${message.params.type}]`, ...message.params.args.map((arg: any) => arg.value ?? arg.description));
    }
  }
}

function controls(tab: Tab, url: string) {
  let visits = 0;
  const run = async (js: string): Promise<unknown> => {
    const { result, exceptionDetails } = await tab.send('Runtime.evaluate', {
      expression: `(async () => { const scene = window.delhi?.scene.getScene('DelhiScene'); const world = scene?.world; return (${js}\n); })()`,
      awaitPromise: true, returnByValue: true,
    }) as any;
    if (exceptionDetails) throw Error('In the page: ' + (exceptionDetails.exception?.description ?? exceptionDetails.text) + '\n  while running: ' + js);
    return result.value;
  };
  const press = (type: string, code: string): Promise<Params> => {
    const key = code.replace(/^Key|^Digit/, '').replace('Space', ' ');
    return tab.send('Input.dispatchKeyEvent', { type, code, key: key.length === 1 ? key.toLowerCase() : key, windowsVirtualKeyCode: keyCode(code) });
  };
  const mouse = (type: string, x: number, y: number): Promise<Params> => tab.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
  const size = (width: number, height: number): Promise<Params> => tab.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  return {
    run, wait, size, log: console.log,
    down: (code: string) => press('rawKeyDown', code),
    up: (code: string) => press('keyUp', code),
    key: async (code: string, ms = 60) => { await press('rawKeyDown', code); await wait(ms); await press('keyUp', code); await wait(40); },
    move: (x: number, y: number) => mouse('mouseMoved', x, y),
    click: async (x: number, y: number) => { await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); await wait(60); },
    shot: async (name: string, scale = 1) => {
      const { data } = await tab.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: await run('innerWidth'), height: await run('innerHeight'), scale } });
      writeFileSync(join(out, name + '.png'), Buffer.from(data as string, 'base64'));
    },
    /** Reloads the page and goes straight to the street, or to the title screen. */
    reload: async (title = false) => {
      // A new query each time, because changing only the part after # would not load the page again.
      await tab.send('Page.navigate', { url: `${url}?${++visits}${title ? '' : '#play'}` });
      if (title) return wait(1500);
      for (let i = 0; i < 200 && !await run('!!scene?.player').catch(() => false); i++) await wait(100);
      await wait(400);
    },
    heap: async () => {
      await tab.send('HeapProfiler.collectGarbage');
      return Math.round(Number((await tab.send('Runtime.getHeapUsage')).usedSize) / 1e5) / 10;
    },
    open: (path: string) => tab.send('Page.navigate', { url: new URL(path, url).href }),
    go: (x: number, y: number, minute?: number) => run(`(() => {
      if (scene.state.phase === 'alarm') scene.choose('wake');
      ${minute === undefined ? '' : `scene.state = { ...scene.state, minuteOfDay: ${minute} };`}
      scene.applyTimeOfDay(); world.teleport(${x}, ${y}); scene.updateZone();
    })()`),
  };
}

function keyCode(code: string): number {
  if (/^Key|^Digit/.test(code)) return code.charCodeAt(code.length - 1);
  return { Space: 32, Enter: 13, Escape: 27, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ShiftLeft: 16 }[code] ?? 0;
}

mkdirSync(out, { recursive: true });
const ticket = await takeTurn();
const profile = mkdtempSync(join(tmpdir(), 'delhi-play-'));
const { BUILT } = process.env;
const server = BUILT
  ? await preview({ logLevel: 'error', build: { outDir: resolve(BUILT) }, preview: { port: 0, host: '127.0.0.1' } })
  : await createServer({ logLevel: 'error', server: { port: 0, hmr: false, watch: null, host: '127.0.0.1' } });
if ('listen' in server) await server.listen();
const { browser, port } = await openBrowser(profile);
writeFileSync(ticket, `${browser.pid}\n${profile}`);
// Being stopped from outside must not leave the browser playing on its own.
for (const signal of ['SIGALRM', 'SIGTERM', 'SIGINT', 'SIGHUP'] as const) process.on(signal, () => {
  browser.kill('SIGKILL');
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  rmSync(ticket, { force: true });
  process.exit(1);
});
let failed = false;
try {
  const tab = await Tab.open(port);
  const api = controls(tab, server.resolvedUrls!.local[0]);
  await api.size(1280, 800);
  if (!BUILT) await api.reload();
  const Scenario = Object.getPrototypeOf(async () => {}).constructor as FunctionConstructor;
  await new Scenario(...Object.keys(api), readFileSync(resolve(file), 'utf8'))(...Object.values(api));
  failed = tab.errors > 0;
} catch (error) {
  console.log(error);
  failed = true;
} finally {
  browser.kill();
  await server.close();
  await wait(200);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  rmSync(ticket, { force: true });
}
process.exit(failed ? 1 : 0);
