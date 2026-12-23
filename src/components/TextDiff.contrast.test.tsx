// The colours TextDiff is drawn in, theme by theme: every piece of text it
// shows (line numbers, the text, the signs, the header, the fold buttons)
// on the surface under it. The review of 0.24.0 measured 4.24:1 for the
// line numbers in graphite in Chromium (textQuiet on diffRemoved); this
// test reads the same pairs from the render, not from the token list.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { TextDiff } from './TextDiff';
import { THEMES } from '../theme/themes';
import { studioThemeVars } from '../theme/studio';
import { renderedContrast } from './contrast.test-helper';

const before = Array.from({ length: 30 }, (_, i) => `line ${i} of the text`).join('\n');
const after = before.replace('line 4 of', 'line four of').replace('line 20 of the text', 'changed 20') + '\nadded tail';

describe.each(['unified', 'split'] as const)('TextDiff %s: text reads on what it is drawn on', (view) => {
    it.each(THEMES.map((t) => [t.id, t] as const))('%s', (_id, theme) => {
        const vars = studioThemeVars(theme.studio);
        const { container } = render(
            <div style={vars as React.CSSProperties}>
                <TextDiff before={before} after={after} view={view} onViewChange={() => {}} beforeLabel="Version 3" afterLabel="Version 4" />
            </div>,
        );
        const pairs = renderedContrast(container, vars, theme.studio.ground);
        // Every kind of text is there: numbers on both diff surfaces, signs, a fold.
        expect(pairs.some((p) => /^\d+$/.test(p.text) && p.bg === theme.studio.diffRemoved!.toLowerCase())).toBe(true);
        expect(pairs.some((p) => /^\d+$/.test(p.text) && p.bg === theme.studio.diffAdded!.toLowerCase())).toBe(true);
        expect(pairs.some((p) => /unchanged line/.test(p.text))).toBe(true);
        // Text 4.5:1 (WCAG 1.4.3); the + and − marks, a graphic beside the
        // hidden word, 3:1 (WCAG 1.4.11).
        const low = pairs.filter((p) => p.ratio < (p.mark ? 3 : 4.5)).map((p) => `${p.text}: ${p.fg} on ${p.bg} = ${p.ratio.toFixed(2)}`);
        expect(pairs.some((p) => p.mark)).toBe(true);
        expect(low).toEqual([]);
    });
});
