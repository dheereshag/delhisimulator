import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { Compiler } from 'inkjs/full';
import { defineConfig, type Plugin } from 'vite';

// Compiles .ink stories at build time, so the game only ships ink's small runtime.
const ink: Plugin = {
  name: 'ink',
  transform(source, id) {
    if (!id.endsWith('.ink')) return null;
    const json = new Compiler(source).Compile().ToJson();
    return { code: `export default ${JSON.stringify(json)}`, map: null, moduleType: 'js' };
  },
};

const phaserSource = /[/\\]phaser[/\\]src[/\\]/;

// Phaser's source uses webpack-style typeof feature switches. Defining the
// identifiers as false would make typeof return a truthy string instead.
const phaser: Plugin = {
  name: 'delhi-phaser',
  apply: 'build',
  enforce: 'pre',
  config() {
    const alias = {
      'phaser-src': fileURLToPath(new URL('./node_modules/phaser/src', import.meta.url)),
      phaser: fileURLToPath(new URL('./build/phaser.js', import.meta.url)),
    };
    return { resolve: { alias } };
  },
  transform(code, id) {
    if (!phaserSource.test(id) || !code.includes('typeof ')) return null;
    return code.replace(/typeof (CANVAS_RENDERER|WEBGL_RENDERER|FEATURE_SOUND|WEBGL_DEBUG|PLUGIN_FBINSTANT|PLUGIN_CAMERA3D)\b/g,
      (_, feature: string) => String(feature.endsWith('_RENDERER')));
  },
};

export default defineConfig({
  base: './',
  // Keep Vite dev startup fast with Phaser’s prebuilt Arcade distribution.
  resolve: {
    alias: {
      howler: fileURLToPath(new URL('./node_modules/howler/dist/howler.core.min.js', import.meta.url)),
      phaser: fileURLToPath(new URL('./node_modules/phaser/dist/phaser-arcade-physics.js', import.meta.url)),
    },
  },
  build: {
    license: { fileName: 'licenses.json' },
    rolldownOptions: {
      output: {
        // Phaser registers plugins across mutually dependent chunks before game boot.
        strictExecutionOrder: true,
        codeSplitting: {
          groups: [
            { name: 'render', test: /phaser[/\\]src[/\\]renderer[/\\]/, priority: 2, includeDependenciesRecursively: false },
            { name: 'world', test: /phaser[/\\]src[/\\](physics|tilemaps|gameobjects|input|loader)[/\\]/, priority: 1, includeDependenciesRecursively: false },
            { name: 'phaser', test: /[/\\](phaser[/\\]src|eventemitter3)[/\\]/, includeDependenciesRecursively: false },
            { name: 'ink', test: /node_modules[/\\]inkjs[/\\]/ },
          ],
        },
      },
    },
  },
  plugins: [phaser, ink, tailwindcss()],
  server: {
    port: 5173,
    strictPort: false,
  },
});
