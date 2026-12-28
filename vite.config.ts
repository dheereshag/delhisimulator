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
  plugins: [ink, tailwindcss()],
  server: {
    port: 5173,
    strictPort: false,
  },
});
