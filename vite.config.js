import { defineConfig } from 'vite';
import { makeWorkPages } from './work-pages.js';

export default defineConfig({
  build: {
    target: 'esnext',
    sourcemap: false,
    // The first page, and one page for every project
    rollupOptions: { input: { main: 'index.html', ...makeWorkPages() } },
  },
});
