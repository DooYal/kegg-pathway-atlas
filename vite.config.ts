import { defineConfig } from 'vite';

export default defineConfig({
  base: '/kegg-pathway-atlas/',
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});

