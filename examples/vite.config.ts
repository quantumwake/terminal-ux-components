// The examples gallery: `npm run examples` (dev server), `npm run
// examples:build` (static site in examples/dist). GitHub Pages serves it
// from /terminal-ux-components/, so the Pages workflow sets GITHUB_PAGES.

import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import tailwind from 'tailwindcss';

const here = import.meta.dirname;

export default defineConfig({
    root: here,
    base: process.env.GITHUB_PAGES ? '/terminal-ux-components/' : '/',
    esbuild: { jsx: 'automatic' },
    // By path, so the config's `content: { relative: true }` globs resolve from examples/.
    css: { postcss: { plugins: [tailwind(resolve(here, 'tailwind.config.js'))] } },
    server: { fs: { allow: [resolve(here, '..')] } },
    build: {
        outDir: resolve(here, 'dist'),
        emptyOutDir: true,
        chunkSizeWarningLimit: 2000,
        rollupOptions: {
            // headlessui's "use client" lines are for React Server Components; harmless here.
            onwarn(warning, warn) {
                if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning);
            },
            input: {
                index: resolve(here, 'index.html'),
                frame: resolve(here, 'frame.html'),
            },
        },
    },
});
