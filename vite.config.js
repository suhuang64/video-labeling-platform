import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const projectRoot = resolve(fileURLToPath(new URL('.', import.meta.url)));

export default defineConfig({
  root: resolve(projectRoot, 'public'),
  plugins: [vue()],
  server: {
    hmr: false,
  },
  build: {
    outDir: resolve(projectRoot, 'dist'),
    emptyOutDir: true,
    sourcemap: false,
  },
});
