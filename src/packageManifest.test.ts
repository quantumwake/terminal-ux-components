// The package manifest: CodeMirror is for the /code-editor entry only, so an
// app that does not use it installs nothing more, and an app that does has
// one copy of @codemirror/state (its own).
import { describe, expect, it } from 'vitest';

const manifest = Object.values(import.meta.glob('../package.json', { eager: true, import: 'default' }))[0] as {
    dependencies?: Record<string, string>;
    peerDependencies: Record<string, string>;
    peerDependenciesMeta: Record<string, { optional?: boolean }>;
    devDependencies: Record<string, string>;
};
const CODEMIRROR = ['@codemirror/state', '@codemirror/view', '@codemirror/commands', '@codemirror/language', '@codemirror/lint', '@codemirror/search', '@codemirror/lang-json', '@codemirror/legacy-modes', '@lezer/highlight'];

describe('package.json', () => {
    it('has CodeMirror as optional peers, never as dependencies', () => {
        for (const name of CODEMIRROR) {
            expect(manifest.dependencies?.[name], name).toBeUndefined();
            expect(manifest.peerDependencies[name], name).toBeDefined();
            expect(manifest.peerDependenciesMeta[name]?.optional, name).toBe(true);
            expect(manifest.devDependencies[name], name).toBe(manifest.peerDependencies[name]);
        }
    });

    it('the main entry does not import CodeMirror', () => {
        const sources = import.meta.glob('./**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
        const editorOnly = new Set(['./code-editor.ts', './components/CodeEditor.tsx', './components/codeLanguages.ts']);
        for (const [path, text] of Object.entries(sources)) {
            if (editorOnly.has(path) || /\.test\.tsx?$/.test(path)) continue;
            expect(/from '@(codemirror|lezer)\//.test(text), path).toBe(false);
        }
    });
});
