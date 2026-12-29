import { mergeConfig } from 'vite';
import config from '../../vite.config.ts';
import { fileURLToPath } from 'node:url';
export default mergeConfig(config, {
  base: '/',
  build: {
    outDir: 'node_modules/.cache/phaser-check',
    rolldownOptions: { input: fileURLToPath(new URL('./index.html', import.meta.url)) },
  },
  resolve: { alias: { 'idb-keyval': fileURLToPath(new URL('./memory.js', import.meta.url)) } },
});
