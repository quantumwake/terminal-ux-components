// The thread position (a number beside each post) is text: it reads at
// 4.5:1 in every theme, on the page and on a panel. Before 0.24.0 it was
// textDim, as low as 1.94:1. And no part draws words in textDim, the
// colour for marks (an inactive chevron).
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { ThreadRow } from './ThreadRow';
import { THEMES } from '../theme/themes';
import { studioThemeVars } from '../theme/studio';
import { renderedContrast } from './contrast.test-helper';

describe('ThreadRow position', () => {
    it.each(THEMES.map((t) => [t.id, t] as const))('%s: reads at 4.5:1 on ground and panel', (_id, theme) => {
        for (const surface of [theme.studio.ground, theme.studio.panel]) {
            const vars = studioThemeVars(theme.studio);
            const { container, unmount } = render(
                <div style={vars as React.CSSProperties}>
                    <ThreadRow pos={2301} glyph="KR" person handle="Kasra" kind="request" at="09:00" text="Export the run log." />
                </div>,
            );
            const pos = renderedContrast(container, vars, surface).find((p) => p.text === '2301');
            expect(pos, 'the position is drawn').toBeDefined();
            expect(Number(pos!.ratio.toFixed(2))).toBeGreaterThanOrEqual(4.5);
            unmount();
        }
    });
});

describe('textDim', () => {
    it('is never the colour of text in a part (only strokes and fills of marks)', () => {
        const sources = import.meta.glob('./*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
        const found: string[] = [];
        for (const [path, text] of Object.entries(sources)) {
            if (/\.test\.tsx$/.test(path)) continue;
            text.split('\n').forEach((line, i) => {
                if (/^\s*(\/\/|\*)/.test(line)) return;
                if (/textDim|text-dim/.test(line) && !/\b(stroke|fill)[=:]\s*\{?\s*studio\.textDim/.test(line)) found.push(`${path}:${i + 1}: ${line.trim()}`);
            });
        }
        expect(found).toEqual([]);
    });
});
