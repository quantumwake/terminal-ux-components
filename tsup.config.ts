import { defineConfig } from 'tsup';

export default defineConfig({
    // The code editor is its own entry, so a page that does not edit code
    // does not load CodeMirror (a dependency, external like every other).
    entry: { index: 'src/index.ts', 'code-editor': 'src/code-editor.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    external: ['react', 'react-dom', 'lucide-react', '@headlessui/react', '@heroicons/react', '@quantumwake/kgraph'],
    treeshake: true,
    splitting: false,
});
