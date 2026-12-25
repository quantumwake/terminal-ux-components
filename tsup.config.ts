import { defineConfig } from 'tsup';

export default defineConfig({
    // The code editor is its own entry, so a page that does not edit code
    // does not load CodeMirror. CodeMirror is an optional peer dependency:
    // it is never bundled, so the page and this library share one
    // @codemirror/state.
    entry: { index: 'src/index.ts', 'code-editor': 'src/code-editor.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    external: ['react', 'react-dom', 'lucide-react', '@headlessui/react', '@heroicons/react', '@quantumwake/kgraph', /^@codemirror\//, /^@lezer\//],
    treeshake: true,
    splitting: false,
});
