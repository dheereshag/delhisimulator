/**
 * Compares every part of Phaser the game uses with what build/phaser.js really contains. A part that is left out
 * there works in development and is undefined in the shipped game.
 *
 *   node scripts/check-phaser.ts
 *
 * Prints what is missing and where it is used, and exits with 1 if anything is.
 */
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import type { Node, SourceFile } from 'typescript/ast';
import { isPropertyAccessExpression } from 'typescript/ast/is';
import { API, type Symbol as Declared } from 'typescript/sync';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));

/** Classes that other modules extend when they are imported, so a missing module leaves only a gap. */
const REGISTRIES: Record<string, string> = {
  GameObjectFactory: 'gameobjects/GameObjectFactory',
  GameObjectCreator: 'gameobjects/GameObjectCreator',
  LoaderPlugin: 'loader/LoaderPlugin',
  FilterList: 'gameobjects/components/FilterList',
};

/** Properties of a scene that only exist when their plugin is there. */
const PLUGINS: Record<string, string> = {
  add: 'GameObjectFactory', make: 'GameObjectCreator', load: 'Loader', time: 'Clock', tweens: 'TweenManager', input: 'InputPlugin',
  physics: 'ArcadePhysics', matter: 'MatterPhysics', lights: 'LightsPlugin', cameras: 'CameraManager', data: 'DataManagerPlugin',
  scene: 'ScenePlugin', children: 'DisplayList', events: 'EventEmitter', sound: 'left out on purpose, howler plays everything',
};

interface Shipped { Phaser: unknown; classes: Record<string, { prototype: object }>; plugins: { hasCore(key: string): boolean } }

/** Bundles the trimmed Phaser alone and runs it beside a pretend page, which is enough for its modules to register. */
async function loadShipped(): Promise<Shipped> {
  const names = Object.keys(REGISTRIES);
  const code = [
    `import Phaser from 'phaser';`, `import plugins from 'phaser-src/plugins/PluginCache';`, `import files from 'phaser-src/loader/FileTypesManager';`,
    ...names.map(name => `import ${name} from 'phaser-src/${REGISTRIES[name]}';`),
    'files.install(LoaderPlugin.prototype);',
    `globalThis.shipped = { Phaser, plugins, classes: { ${names.join(', ')} } };`,
  ].join('\n');
  const result = await build({
    root, logLevel: 'error', publicDir: false,
    plugins: [{ name: 'shipped', enforce: 'pre', resolveId: id => id === 'shipped' ? '\0shipped' : null, load: id => id === '\0shipped' ? code : null }],
    build: { write: false, minify: false, rolldownOptions: { input: 'shipped', output: { format: 'iife', codeSplitting: false } } },
  }) as { output: { code?: string }[] };
  const page = createContext(pretendPage());
  runInContext(result.output[0].code!, page);
  return page.shipped as Shipped;
}

/** Answers every question of Phaser's device checks with more of itself. */
function pretendPage(): Record<string, unknown> {
  const anything: object = new Proxy(function () { /* can be called, constructed and read */ }, {
    get: (_, key) => key === Symbol.toPrimitive ? () => '' : anything,
    apply: () => anything,
    construct: () => anything,
  });
  const page: Record<string, unknown> = {
    document: anything, Image: anything, HTMLElement: class {}, HTMLCanvasElement: class {}, HTMLVideoElement: class {}, navigator: { userAgent: '', appVersion: '' }, console, performance, addEventListener: () => {},
  };
  return Object.assign(page, { window: page, self: page });
}

/** The class and the member, for anything declared in Phaser's types. */
function memberOf(symbol: Declared | undefined): [string, string] | null {
  if (!symbol?.declarations[0]?.path.endsWith('/phaser.d.ts')) return null;
  return [symbol.getParent()?.name ?? '', symbol.name];
}

function accesses(file: SourceFile): Node[] {
  const found: Node[] = [];
  const visit = (node: Node): void => {
    if (isPropertyAccessExpression(node)) found.push(node);
    node.forEachChild(visit);
  };
  visit(file);
  return found;
}

function has({ Phaser, classes, plugins }: Shipped, use: string): boolean {
  const [owner, member] = use.split('.');
  if (owner in classes) return member in classes[owner].prototype;
  if (owner === 'Scene' && member in PLUGINS) return plugins.hasCore(PLUGINS[member]);
  if (owner !== 'Phaser') return true;
  return use.split('.').slice(1).reduce<any>((at, name) => at?.[name], Phaser) !== undefined;
}

/** Everything of Phaser's in the source, as Phaser.Math.Clamp or GameObjectFactory.image, with the places that use it. */
function collectUses(): Map<string, string[]> {
  const api = new API({ cwd: root });
  const { program, checker } = api.createSnapshot({ openProjects: [root + 'tsconfig.json'] }).getProjects()[0];
  const uses = new Map<string, string[]>();
  for (const name of program.getSourceFileNames().filter(path => path.startsWith(root + 'src/'))) {
    const file = program.getSourceFile(name)!;
    const nodes = accesses(file);
    checker.getSymbolAtLocation(nodes).forEach((symbol, i) => {
      const member = memberOf(symbol);
      if (!member) return;
      const text = file.text.slice(nodes[i].pos, nodes[i].end).trim();
      const use = /^Phaser(\.\w+)+$/.test(text) ? text : member.join('.');
      const line = file.text.slice(0, nodes[i].end).split('\n').length;
      uses.set(use, [...uses.get(use) ?? [], `${name.slice(root.length)}:${line}`]);
    });
  }
  api.close();
  return uses;
}

const shipped = await loadShipped();
const uses = collectUses();
const missing = [...uses].filter(([use]) => !has(shipped, use));
for (const [use, places] of missing) console.log(`${use} is missing from build/phaser.js: ${places.slice(0, 5).join(', ')}`);
console.log(`${uses.size} parts of Phaser in use, ${missing.length} missing`);
process.exit(missing.length ? 1 : 0);
