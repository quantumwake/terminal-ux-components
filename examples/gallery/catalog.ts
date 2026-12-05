// The examples, found on disk: every examples/<id>/story.tsx. The source
// is read raw (for the Code tab and the component list); the module itself
// is loaded only by the frame that shows it.

import { GROUPS, MANIFEST } from './manifest';
import type { Layout } from './manifest';

export const PACKAGE = '@quantumwake/terminal-ux-components';
export const REPO = 'https://github.com/quantumwake/terminal-ux-components';

const RAW = import.meta.glob('../*/story.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export interface Example {
    id: string;
    title: string;
    description: string;
    group: string;
    layout: Layout;
    /** The library's exports this story uses, read from its imports. */
    components: string[];
    /** The story as it is in the repo. */
    source: string;
    /** The story as an app would write it: imports from the package, not ../../src. */
    code: string;
    /** Repo-relative path, for the "view on GitHub" link. */
    path: string;
}

const idOf = (file: string) => file.split('/').slice(-2)[0];

const titleOf = (id: string) => id.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

// `import { A, B as C, type D } from '../../src/...'` → A, B (types left out).
function componentsOf(source: string): string[] {
    const names = new Set<string>();
    const re = /import\s+(type\s+)?\{([^}]*)\}\s+from\s+['"]\.\.\/\.\.\/src[^'"]*['"]/g;
    for (const m of source.matchAll(re)) {
        if (m[1]) continue;
        for (const part of m[2].split(',')) {
            const p = part.trim();
            if (!p || p.startsWith('type ')) continue;
            const name = p.split(/\s+as\s+/)[0].trim();
            if (/^[A-Z]/.test(name) || /^use[A-Z]/.test(name)) names.add(name);
        }
    }
    return [...names].sort();
}

// Every ../../src import becomes one import from the package; the names
// are all exported from its index.
function asConsumer(source: string): string {
    return source.replace(/from\s+['"]\.\.\/\.\.\/src(\/[^'"]*)?['"]/g, `from '${PACKAGE}'`);
}

export const EXAMPLES: Example[] = Object.entries(RAW)
    .map(([file, source]) => {
        const id = idOf(file);
        const meta = MANIFEST[id];
        return {
            id,
            title: meta?.title ?? titleOf(id),
            description: meta?.description ?? '',
            group: meta?.group ?? 'More',
            layout: meta?.layout ?? 'padded',
            components: componentsOf(source),
            source,
            code: asConsumer(source),
            path: `examples/${id}/story.tsx`,
        };
    })
    .sort((a, b) => {
        const ga = GROUPS.indexOf(a.group);
        const gb = GROUPS.indexOf(b.group);
        const order = (ga < 0 ? GROUPS.length : ga) - (gb < 0 ? GROUPS.length : gb);
        if (order) return order;
        const ia = Object.keys(MANIFEST).indexOf(a.id);
        const ib = Object.keys(MANIFEST).indexOf(b.id);
        return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib) || a.id.localeCompare(b.id);
    });

export const findExample = (id: string) => EXAMPLES.find((e) => e.id === id);
