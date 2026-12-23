import { describe, expect, it } from 'vitest';
import { studioDark } from './studio';
import { DEFAULT_THEME_ID, THEMES, findTheme, themeStylesheet, themeVars } from './themes';

// WCAG relative luminance and contrast, for holding every theme to the
// floors the style guide states.
function luminance(hex: string): number {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a: string, b: string): number {
    const [x, y] = [luminance(a), luminance(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
// What the CSS filter brightness(by) makes of a colour.
function brighter(hex: string, by: number): string {
    return '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by)).toString(16).padStart(2, '0')).join('');
}

describe('THEMES', () => {
    it('keeps the ids an app already stores, in the menu order', () => {
        expect(THEMES.map((t) => t.id)).toEqual(['graphite', 'dark', 'light', 'linen', 'slate', 'dusk', 'tide', 'bbs', 'phosphor', 'october']);
        expect(DEFAULT_THEME_ID).toBe('graphite');
        expect(findTheme('dark')?.label).toBe('Oxide');
        expect(findTheme('light')?.label).toBe('Paper');
        expect(findTheme('nope')).toBeUndefined();
    });

    it('draws Oxide with the library fallbacks, so a page with no theme set is unchanged', () => {
        expect(findTheme('dark')?.studio).toBe(studioDark);
    });

    it('keeps the Studio palettes as drawn today', () => {
        const graphite = findTheme('graphite')!.studio;
        expect([graphite.ground, graphite.panel, graphite.card, graphite.accent, graphite.splitter]).toEqual(['#1e1f22', '#25262a', '#2b2c31', '#e8743b', '#8a8b93']);
        const paper = findTheme('light')!.studio;
        expect([paper.ground, paper.card, paper.text, paper.accent, paper.segment]).toEqual(['#e7edf3', '#ffffff', '#1c232c', '#b3470f', '#ffffff']);
    });

    it('gives every theme every token', () => {
        const keys = Object.keys(studioDark).sort();
        for (const t of THEMES) {
            expect(Object.keys(t.studio).sort(), t.id).toEqual(keys);
            expect(Object.keys(t.studio.job).sort(), t.id).toEqual(Object.keys(studioDark.job).sort());
            expect(t.studio.series, t.id).toHaveLength(8);
            for (const v of Object.values(themeVars(t))) expect(v, t.id).toMatch(/^#[0-9a-f]{6}$/);
        }
    });

    it.each(THEMES.map((t) => [t.id, t] as const))('%s meets the contrast floors', (_id, t) => {
        const s = t.studio;
        for (const surface of [s.ground, s.panel, s.card]) {
            expect(contrast(s.text, surface)).toBeGreaterThanOrEqual(7);
            expect(contrast(s.textMuted, surface)).toBeGreaterThanOrEqual(4.5);
            expect(contrast(s.textFaint, surface)).toBeGreaterThanOrEqual(4.5);
            expect(contrast(s.accent, surface)).toBeGreaterThanOrEqual(3);
            for (const state of [s.danger, s.warning, s.success, s.info]) expect(contrast(state, surface)).toBeGreaterThanOrEqual(3);
            // Danger is also the text of the quiet danger button, and
            // `ground` is the text on the filled one.
            expect(contrast(s.danger, surface)).toBeGreaterThanOrEqual(4.5);
        }
        // The filled danger button brightens as a whole under the pointer (its words too).
        expect(contrast(brighter(s.ground, 1.08), brighter(s.danger, 1.08))).toBeGreaterThanOrEqual(4.5);
        expect(contrast(s.ink, s.accent)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(s.splitter, s.selected)).toBeGreaterThanOrEqual(3);
    });

    it.each(THEMES.map((t) => [t.id, t] as const))('%s: code colours read as text, and text reads on a diff line', (_id, t) => {
        const s = t.studio;
        for (const surface of [s.ground, s.panel, s.card]) {
            for (const code of [s.codeKeyword, s.codeString, s.codeNumber, s.codeName, s.codeComment]) expect(contrast(code!, surface)).toBeGreaterThanOrEqual(4.5);
        }
        for (const [line, mark] of [[s.diffAdded!, s.success], [s.diffRemoved!, s.danger]]) {
            expect(contrast(s.text, line)).toBeGreaterThanOrEqual(7);
            expect(contrast(s.textFaint, line)).toBeGreaterThanOrEqual(4.5);
            // The + and − marks are drawn in the state colour.
            expect(contrast(mark, line)).toBeGreaterThanOrEqual(3);
            expect(line).not.toBe(s.card);
        }
    });

    // Line numbers (TextDiff, the CodeEditor gutter) are text a person reads:
    // they use textFaint, which reads at 4.5:1 on every surface they sit on.
    // textQuiet does not (2.78:1 on a dusk diff line).
    it.each(THEMES.map((t) => [t.id, t] as const))('%s: line numbers read on the gutter, the table and a diff line', (_id, t) => {
        const s = t.studio;
        for (const surface of [s.panel, s.card, s.diffAdded!, s.diffRemoved!]) expect(contrast(s.textFaint, surface)).toBeGreaterThanOrEqual(4.5);
    });

    // The surfaces the library draws text on: the page, the header and status
    // bar, panels and menus, cards, the inspector, a hovered or picked row or
    // segment, a track, a focused pane, an active or waiting row. Quiet and
    // faint text is 11-12 px (group labels, status-bar labels, field
    // captions): 4.5:1 on each, the floor for small text (WCAG 1.4.3). The
    // review of 0.24.0 measured 3.82-4.34:1 in Chromium for textQuiet in
    // slate, dusk, tide, bbs, phosphor and october.
    const TEXT_SURFACES = ['ground', 'header', 'panel', 'card', 'selected', 'segment', 'rowSelected', 'inspector', 'track', 'paneFocus', 'activeSurface', 'waitingSurface'] as const;

    it.each(THEMES.map((t) => [t.id, t] as const))('%s: faint and quiet text reads at 4.5:1 on every surface that carries text', (_id, t) => {
        const s = t.studio;
        const low: string[] = [];
        for (const token of ['textMuted', 'textFaint', 'textQuiet'] as const) {
            for (const surface of TEXT_SURFACES) {
                const r = contrast(s[token], s[surface]);
                if (r < 4.5) low.push(`${token} ${s[token]} on ${surface} ${s[surface]}: ${r.toFixed(2)}`);
            }
        }
        expect(low).toEqual([]);
    });

    it.each(THEMES.map((t) => [t.id, t] as const))('%s: the text ladder keeps its order (text > muted > faint >= quiet > dim)', (_id, t) => {
        const s = t.studio;
        const on = (c: string) => contrast(c, s.card);
        expect(on(s.text)).toBeGreaterThan(on(s.textMuted));
        expect(on(s.textMuted)).toBeGreaterThan(on(s.textFaint));
        expect(on(s.textQuiet)).toBeGreaterThan(on(s.textDim));
        // Faint and quiet are one colour in the light themes; where they
        // differ, faint stands a visible step (10%) above quiet.
        if (s.textFaint !== s.textQuiet) expect(on(s.textFaint)).toBeGreaterThanOrEqual(1.1 * on(s.textQuiet));
        // codeComment is textFaint (see "Deriving" in the style guide).
        expect(s.codeComment).toBe(s.textFaint);
    });

    it('climbs the ladder: each step is a different surface from the one under it', () => {
        for (const t of THEMES) {
            const s = t.studio;
            expect(new Set([s.ground, s.panel]).size, t.id).toBe(2);
            expect(s.selected, t.id).not.toBe(s.panel);
        }
    });
});

describe('themeStylesheet', () => {
    it('writes one rule per theme on data-theme, with its colour scheme', () => {
        const css = themeStylesheet();
        for (const t of THEMES) expect(css).toContain(`[data-theme="${t.id}"]{color-scheme:${t.scheme};`);
        expect(css).toContain('--studio-ground:#1e1f22;');
        expect(css).toContain('--m-base:#1e1f22;');
        expect(css).toContain('--studio-series-1:');
    });

    it("resolves 'system' in CSS: Graphite, and Paper when the device prefers light", () => {
        const css = themeStylesheet();
        expect(css).toContain('[data-theme="system"]{color-scheme:dark;--studio-ground:#1e1f22;');
        expect(css).toContain('@media (prefers-color-scheme: light){[data-theme="system"]{color-scheme:light;--studio-ground:#e7edf3;');
    });
});
