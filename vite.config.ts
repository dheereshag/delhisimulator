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

export default defineConfig({
  base: './',
  // Phaser's official Arcade build keeps both renderers and omits unused Matter physics.
  resolve: {
    alias: {
      howler: fileURLToPath(new URL('./node_modules/howler/dist/howler.core.min.js', import.meta.url)),
      phaser: fileURLToPath(new URL('./node_modules/phaser/dist/phaser-arcade-physics.js', import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'phaser', test: /node_modules[/\\]phaser[/\\]/ },
            { name: 'ink', test: /node_modules[/\\]inkjs[/\\]/ },
          ],
        },
      },
    },
  },
  plugins: [ink, tailwindcss()],
  server: {
    port: 5173,
    strictPort: false,
  },
});
