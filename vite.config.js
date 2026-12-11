import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    assetsInlineLimit: 4096,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        level1: resolve(import.meta.dirname, 'level-1/index.html'),
        level2: resolve(import.meta.dirname, 'level-2/index.html'),
        level3: resolve(import.meta.dirname, 'level-3/index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three-vendor';
          if (id.includes('node_modules/gsap') || id.includes('node_modules/lenis')) return 'motion-vendor';
        },
      },
    },
  },
});
