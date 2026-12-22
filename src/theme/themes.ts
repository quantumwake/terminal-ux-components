// The named themes every app shares (docs/STYLE-GUIDE.md, "Themes").
//
// A theme is two palettes, written as CSS variables on one element:
//
//   - studio:   the --studio-* tokens the Studio components read (theme/studio.ts)
//   - midnight: the --m-* tokens a host's Tailwind `midnight-*` colours point at,
//               so the older Tailwind components follow the same theme
//
// The ids, labels and colours are the ones the agent studio portal already
// stores and draws, so an app that saved 'dark' or 'light' keeps its look:
//
//   - graphite, dark (Oxide), light (Paper): the Studio palettes verbatim
//   - the other seven: their Classic --m-* palettes verbatim, and a Studio
//     palette derived from those by one rule (the derivation is in the style
//     guide), since Studio had no palette of its own for them
//
// themeStylesheet() turns the list into CSS keyed by [data-theme="<id>"];
// ThemeProvider's `choice` sets that attribute on <html>.

import { studioDark, studioThemeVars } from './studio';
import type { StudioPalette } from './studio';

export type ThemeScheme = 'dark' | 'light';

/** The --m-* palette a host's Tailwind `midnight-*` colours read. */
export interface MidnightPalette {
    base: string;
    surface: string;
    elevated: string;
    raised: string;
    input: string;
    border: string;
    borderSubtle: string;
    borderGlow: string;
    textPrimary: string;
    textSecondary: string;
    textBody: string;
    textMuted: string;
    textSubdued: string;
    textDisabled: string;
    textHint: string;
    textLabel: string;
    accent: string;
    accentBright: string;
    accentGlow: string;
}

export interface ThemeDefinition {
    /** Stable id: what is stored, and the value of data-theme. */
    id: string;
    label: string;
    /** A few words under the label in the Appearance menu. */
    hint: string;
    /** Drives the CSS color-scheme (form controls, scrollbars) and 'system'. */
    scheme: ThemeScheme;
    /** Ground and accent, drawn as the theme's chip in the menu. */
    swatch: [string, string];
    studio: StudioPalette;
    midnight: MidnightPalette;
}

// Chart colours (style guide, "Data visualisation"): the same eight hues in
// a fixed order, stepped once for dark grounds and once for light ones.
const SERIES_DARK = studioDark.series;
const SERIES_LIGHT = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'];

// The dark themes' job colours: Graphite's, with the builder in the theme's
// own accent (as Oxide draws it).
const darkJob = (accent: string) => ({ coordinator: '#f2b35b', builder: accent, reviewer: '#7cb2df', security: '#cfa6de', person: '#a6d8a2' });
const lightJob = (accent: string) => ({ coordinator: '#9a5b00', builder: accent, reviewer: '#2563a8', security: '#7a4a9e', person: '#2e7a3a' });

const darkStates = { danger: '#f0675f', warning: '#e5a83b', success: '#4cc38a', info: '#7cb2df' };
const lightStates = { danger: '#c0362c', warning: '#a15c00', success: '#2e7a3a', info: '#2563a8' };

const graphite: ThemeDefinition = {
    id: 'graphite',
    label: 'Graphite',
    hint: 'The softer dark',
    scheme: 'dark',
    swatch: ['#1e1f22', '#e8743b'],
    studio: {
        ground: '#1e1f22', header: '#232428', panel: '#25262a', card: '#2b2c31', selected: '#3b3c42', segment: '#3b3c42', line: '#3c3d44',
        text: '#f1ece6', textMuted: '#d3ccc4', textFaint: '#b8b1a9', textQuiet: '#aaa39b', textBody: '#e8e2db', textDim: '#9a948c',
        accent: '#e8743b', accentLine: '#7a4528', ink: '#160d07', personInk: '#0d1a0c', notice: '#f3d2b0', link: '#f2a679',
        inspector: '#222327', terminal: '#191a1d', dashed: '#4d4e55', track: '#28292d', waitingSurface: '#2c2824', rowSelected: '#323338',
        rule: '#313237', threadRule: '#2d2e33', activeSurface: '#302a25', splitter: '#8a8b93', waiting: '#f2cf4a',
        chip: '#3d2c20', paneFocus: '#2c2d32', grip: '#74757d', ...darkStates,
        job: { coordinator: '#f2b35b', builder: '#e8743b', reviewer: '#7cb2df', security: '#cfa6de', person: '#a6d8a2' },
        codeKeyword: '#f2a679', codeString: '#2ba67b', codeNumber: '#c98500', codeName: '#5195e8', codeComment: '#b8b1a9', diffAdded: '#324a43', diffRemoved: '#52383a',
        series: SERIES_DARK,
    },
    midnight: {
        base: '#1e1f22', surface: '#25262a', elevated: '#303136', raised: '#3b3c42', input: '#1a1b1e', border: '#3c3d44', borderSubtle: '#4d4e55', borderGlow: '#5d5e66',
        textPrimary: '#f6f1ea', textSecondary: '#ece6df', textBody: '#ddd6cd', textMuted: '#c2b9ae', textSubdued: '#9a948c', textDisabled: '#74757d', textHint: '#9a948c', textLabel: '#c2b9ae',
        accent: '#ff8a3d', accentBright: '#ffb070', accentGlow: '#ffc896',
    },
};

const oxide: ThemeDefinition = {
    id: 'dark',
    label: 'Oxide',
    hint: 'The original dark',
    scheme: 'dark',
    swatch: ['#1c1814', '#ff8a3d'],
    // The library's own fallbacks: a page with no theme set draws Oxide.
    studio: studioDark,
    midnight: {
        base: '#110f0c', surface: '#1c1814', elevated: '#252018', raised: '#2e2822', input: '#0b0a08', border: '#2e2822', borderSubtle: '#3a342c', borderGlow: '#4a4238',
        textPrimary: '#f4eee6', textSecondary: '#e8e0d4', textBody: '#cfc4b6', textMuted: '#b5a898', textSubdued: '#8a7f72', textDisabled: '#6e665c', textHint: '#8a7f72', textLabel: '#b5a898',
        accent: '#ff8a3d', accentBright: '#ffb070', accentGlow: '#ffc896',
    },
};

const paper: ThemeDefinition = {
    id: 'light',
    label: 'Paper',
    hint: 'Daylight',
    scheme: 'light',
    swatch: ['#f4f7fa', '#c24e12'],
    studio: {
        ground: '#e7edf3', header: '#f4f7fa', panel: '#f4f7fa', card: '#ffffff', selected: '#dfe6ee', segment: '#ffffff', line: '#c5ced8',
        text: '#1c232c', textMuted: '#3f4853', textFaint: '#56606b', textQuiet: '#56606b', textBody: '#2b333c', textDim: '#606973',
        accent: '#b3470f', accentLine: '#e0a882', ink: '#ffffff', personInk: '#ffffff', notice: '#8a4310', link: '#a8410c',
        inspector: '#eef2f6', terminal: '#f7f9fb', dashed: '#a9b3be', track: '#d5dce4', waitingSurface: '#fbefe7', rowSelected: '#e3e9f0',
        rule: '#d4dbe3', threadRule: '#dce2e9', activeSurface: '#fcf0e8', splitter: '#77808b', waiting: '#8a6d00',
        chip: '#fbe6d8', paneFocus: '#e4ebf2', grip: '#9aa3ad', ...lightStates,
        job: lightJob('#b3470f'),
        codeKeyword: '#a8410c', codeString: '#127753', codeNumber: '#8e6100', codeName: '#256abc', codeComment: '#56606b', diffAdded: '#e2ece3', diffRemoved: '#f6e3e1',
        series: SERIES_LIGHT,
    },
    midnight: {
        base: '#e7edf3', surface: '#f4f7fa', elevated: '#ffffff', raised: '#e7edf3', input: '#dce3eb', border: '#c5ced8', borderSubtle: '#d4dbe3', borderGlow: '#b0b9c4',
        textPrimary: '#1c232c', textSecondary: '#1c232c', textBody: '#3a424c', textMuted: '#5c6570', textSubdued: '#7a8490', textDisabled: '#9aa3ad', textHint: '#7a8490', textLabel: '#5c6570',
        accent: '#c24e12', accentBright: '#d45e18', accentGlow: '#e07030',
    },
};

const linen: ThemeDefinition = {
    id: 'linen',
    label: 'Linen',
    hint: 'Cream and ink',
    scheme: 'light',
    swatch: ['#f8f4ec', '#2b4f9e'],
    studio: {
        ground: '#f1ebdf', header: '#f8f4ec', panel: '#f8f4ec', card: '#fffdf8', selected: '#e9e0cf', segment: '#fffdf8', line: '#d6cab5',
        text: '#1f2433', textMuted: '#3b4152', textFaint: '#575c6b', textQuiet: '#575c6b', textBody: '#262c3d', textDim: '#6a6d78',
        accent: '#2b4f9e', accentLine: '#a9b8da', ink: '#ffffff', personInk: '#ffffff', notice: '#233f7e', link: '#2b4f9e',
        inspector: '#f4efe5', terminal: '#fbf8f1', dashed: '#bfb198', track: '#e6ddcc', waitingSurface: '#f6efe2', rowSelected: '#efe7d8',
        rule: '#e0d6c4', threadRule: '#e6ddcc', activeSurface: '#eef0f5', splitter: '#7a7466', waiting: '#8a6d00',
        chip: '#dfe5f3', paneFocus: '#f3ede1', grip: '#a19f9c', ...lightStates,
        job: lightJob('#2b4f9e'),
        codeKeyword: '#2b4f9e', codeString: '#127753', codeNumber: '#8e6100', codeName: '#256abc', codeComment: '#575c6b', diffAdded: '#e2ebdd', diffRemoved: '#f6e1db',
        series: SERIES_LIGHT,
    },
    midnight: {
        base: '#f1ebdf', surface: '#f8f4ec', elevated: '#fffdf8', raised: '#ece4d5', input: '#e6ddcc', border: '#d6cab5', borderSubtle: '#e0d6c4', borderGlow: '#bfb198',
        textPrimary: '#1f2433', textSecondary: '#262c3d', textBody: '#3b4152', textMuted: '#5f6474', textSubdued: '#7c7f8a', textDisabled: '#a19f9c', textHint: '#7c7f8a', textLabel: '#5f6474',
        accent: '#2b4f9e', accentBright: '#3a63b8', accentGlow: '#5b82d0',
    },
};

// The six themes below are Classic palettes with a Studio palette derived
// by the rule in the style guide (Themes, "Deriving a Studio palette"). The
// values were computed once and written out, so a reviewer reads colours,
// not code; themes.test.ts holds them to the contrast floors.
const slate: ThemeDefinition = {
    id: 'slate',
    label: 'Slate',
    hint: 'Clean professional',
    scheme: 'dark',
    swatch: ['#161b22', '#7aa2c7'],
    studio: {
        ground: '#0e1116', header: '#14181e', panel: '#161b22', card: '#1a2029', selected: '#212834', segment: '#212834', line: '#2c3542',
        text: '#f2f5f8', textMuted: '#c5ced8', textFaint: '#8b97a6', textQuiet: '#6e7b8b', textBody: '#e4e9ef', textDim: '#556070',
        accent: '#7aa2c7', accentLine: '#394b5d', ink: '#0e1116', personInk: '#0e1116', notice: '#d5e4f0', link: '#b7d0e6',
        inspector: '#12161c', terminal: '#0a0d12', dashed: '#3a4454', track: '#191f28', waitingSurface: '#1b222a', rowSelected: '#1e2630',
        rule: '#212832', threadRule: '#1e242d', activeSurface: '#1d242e', splitter: '#69717d', waiting: '#f2cf4a',
        chip: '#26313c', paneFocus: '#1b212b', grip: '#4a5362', ...darkStates,
        job: darkJob('#7aa2c7'),
        codeKeyword: '#b7d0e6', codeString: '#199e70', codeNumber: '#c98500', codeName: '#3d89e6', codeComment: '#8b97a6', diffAdded: '#203234', diffRemoved: '#3a2b31',
        series: SERIES_DARK,
    },
    midnight: {
        base: '#0e1116', surface: '#161b22', elevated: '#1c232d', raised: '#242c38', input: '#0a0d12', border: '#2c3542', borderSubtle: '#3a4454', borderGlow: '#4d5b6e',
        textPrimary: '#f2f5f8', textSecondary: '#e4e9ef', textBody: '#c5ced8', textMuted: '#8b97a6', textSubdued: '#6e7b8b', textDisabled: '#556070', textHint: '#6e7b8b', textLabel: '#8b97a6',
        accent: '#7aa2c7', accentBright: '#b7d0e6', accentGlow: '#d5e4f0',
    },
};

const dusk: ThemeDefinition = {
    id: 'dusk',
    label: 'Dusk',
    hint: 'Indigo and violet',
    scheme: 'dark',
    swatch: ['#171425', '#b18cff'],
    studio: {
        ground: '#100e1a', header: '#151222', panel: '#171425', card: '#1c182c', selected: '#242039', segment: '#242039', line: '#2d2745',
        text: '#f3f0ff', textMuted: '#c4bce0', textFaint: '#9c93bd', textQuiet: '#776f96', textBody: '#e2dcf7', textDim: '#5a5378',
        accent: '#b18cff', accentLine: '#504076', ink: '#100e1a', personInk: '#100e1a', notice: '#f0a6ca', link: '#d2b8ff',
        inspector: '#141120', terminal: '#0b0913', dashed: '#3a3358', track: '#1b182b', waitingSurface: '#1f1a30', rowSelected: '#221d35',
        rule: '#221e35', threadRule: '#1f1b30', activeSurface: '#221c34', splitter: '#716c87', waiting: '#f2cf4a',
        chip: '#302748', paneFocus: '#1d1a2f', grip: '#524b6c', ...darkStates,
        job: darkJob('#b18cff'),
        codeKeyword: '#d2b8ff', codeString: '#199e70', codeNumber: '#c98500', codeName: '#3987e5', codeComment: '#9c93bd', diffAdded: '#24333b', diffRemoved: '#462836',
        series: SERIES_DARK,
    },
    midnight: {
        base: '#100e1a', surface: '#171425', elevated: '#1f1b31', raised: '#28233e', input: '#0b0913', border: '#2d2745', borderSubtle: '#3a3358', borderGlow: '#524877',
        textPrimary: '#f3f0ff', textSecondary: '#e2dcf7', textBody: '#c4bce0', textMuted: '#9c93bd', textSubdued: '#776f96', textDisabled: '#5a5378', textHint: '#776f96', textLabel: '#9c93bd',
        accent: '#b18cff', accentBright: '#d2b8ff', accentGlow: '#f0a6ca',
    },
};

const tide: ThemeDefinition = {
    id: 'tide',
    label: 'Tide',
    hint: 'Deep sea',
    scheme: 'dark',
    swatch: ['#0c1b1e', '#2fd6c3'],
    studio: {
        ground: '#071214', header: '#0b181b', panel: '#0c1b1e', card: '#0f2024', selected: '#152a2f', segment: '#152a2f', line: '#1a363b',
        text: '#e8fbfb', textMuted: '#a9cfd0', textFaint: '#7fa9ab', textQuiet: '#5e8587', textBody: '#d0eeee', textDim: '#45656a',
        accent: '#2fd6c3', accentLine: '#17605a', ink: '#071214', personInk: '#071214', notice: '#c2fbf3', link: '#7ff0e2',
        inspector: '#0a1719', terminal: '#040c0d', dashed: '#24464c', track: '#0f2023', waitingSurface: '#0e2426', rowSelected: '#13272b',
        rule: '#13292d', threadRule: '#112428', activeSurface: '#0e282a', splitter: '#5d767b', waiting: '#f2cf4a',
        chip: '#123938', paneFocus: '#102226', grip: '#3a595e', ...darkStates,
        job: darkJob('#2fd6c3'),
        codeKeyword: '#7ff0e2', codeString: '#199e70', codeNumber: '#c98500', codeName: '#3987e5', codeComment: '#7fa9ab', diffAdded: '#1b3f37', diffRemoved: '#3c2e30',
        series: SERIES_DARK,
    },
    midnight: {
        base: '#071214', surface: '#0c1b1e', elevated: '#112428', raised: '#172e33', input: '#040c0d', border: '#1a363b', borderSubtle: '#24464c', borderGlow: '#336169',
        textPrimary: '#e8fbfb', textSecondary: '#d0eeee', textBody: '#a9cfd0', textMuted: '#7fa9ab', textSubdued: '#5e8587', textDisabled: '#45656a', textHint: '#5e8587', textLabel: '#7fa9ab',
        accent: '#2fd6c3', accentBright: '#7ff0e2', accentGlow: '#c2fbf3',
    },
};

const bbs: ThemeDefinition = {
    id: 'bbs',
    label: 'BBS',
    hint: 'Amber on black',
    scheme: 'dark',
    swatch: ['#14110c', '#ffb000'],
    studio: {
        ground: '#0c0a06', header: '#120f0a', panel: '#14110c', card: '#19150e', selected: '#211c12', segment: '#211c12', line: '#3a2e14',
        text: '#ffe7a3', textMuted: '#c9a85c', textFaint: '#a08040', textQuiet: '#856f41', textBody: '#f0d48a', textDim: '#5c4a24',
        accent: '#ffb000', accentLine: '#6d4c04', ink: '#0c0a06', personInk: '#0c0a06', notice: '#ffe08a', link: '#ffc44d',
        inspector: '#100e09', terminal: '#070605', dashed: '#4a3b1c', track: '#18150e', waitingSurface: '#20190b', rowSelected: '#1e1a11',
        rule: '#272010', threadRule: '#211b0f', activeSurface: '#241c0b', splitter: '#72664e', waiting: '#f2cf4a',
        chip: '#3a2a0a', paneFocus: '#1a170f', grip: '#584b2e', ...darkStates,
        job: darkJob('#ffb000'),
        codeKeyword: '#ffc44d', codeString: '#199e70', codeNumber: '#c98500', codeName: '#3987e5', codeComment: '#a08040', diffAdded: '#1c1f15', diffRemoved: '#261a13',
        series: SERIES_DARK,
    },
    midnight: {
        base: '#0c0a06', surface: '#14110c', elevated: '#1c1810', raised: '#241e14', input: '#070605', border: '#3a2e14', borderSubtle: '#4a3b1c', borderGlow: '#6b5424',
        textPrimary: '#ffe7a3', textSecondary: '#f0d48a', textBody: '#c9a85c', textMuted: '#a08040', textSubdued: '#7a6230', textDisabled: '#5c4a24', textHint: '#7a6230', textLabel: '#a08040',
        accent: '#ffb000', accentBright: '#ffc44d', accentGlow: '#ffe08a',
    },
};

const phosphor: ThemeDefinition = {
    id: 'phosphor',
    label: 'Phosphor',
    hint: 'Green on black',
    scheme: 'dark',
    swatch: ['#0c120c', '#3dcc6e'],
    studio: {
        ground: '#050805', header: '#0a0f0a', panel: '#0c120c', card: '#101710', selected: '#161f16', segment: '#161f16', line: '#1e3a22',
        text: '#d8ffd0', textMuted: '#8fbf86', textFaint: '#6a9a62', textQuiet: '#55794f', textBody: '#b6e8ac', textDim: '#3a5436',
        accent: '#3dcc6e', accentLine: '#1b562f', ink: '#050805', personInk: '#050805', notice: '#c8ffd0', link: '#7dff9a',
        inspector: '#090d09', terminal: '#030503', dashed: '#2a4a30', track: '#0f160f', waitingSurface: '#0e1b11', rowSelected: '#141c14',
        rule: '#152617', threadRule: '#122014', activeSurface: '#0f1f13', splitter: '#556e59', waiting: '#f2cf4a',
        chip: '#14301c', paneFocus: '#111811', grip: '#37553c', ...darkStates,
        job: darkJob('#3dcc6e'),
        codeKeyword: '#7dff9a', codeString: '#199e70', codeNumber: '#c98500', codeName: '#3987e5', codeComment: '#6a9a62', diffAdded: '#172c1f', diffRemoved: '#34241d',
        series: SERIES_DARK,
    },
    midnight: {
        base: '#050805', surface: '#0c120c', elevated: '#121a12', raised: '#182218', input: '#030503', border: '#1e3a22', borderSubtle: '#2a4a30', borderGlow: '#3d6b44',
        textPrimary: '#d8ffd0', textSecondary: '#b6e8ac', textBody: '#8fbf86', textMuted: '#6a9a62', textSubdued: '#4e7348', textDisabled: '#3a5436', textHint: '#4e7348', textLabel: '#6a9a62',
        accent: '#3dcc6e', accentBright: '#7dff9a', accentGlow: '#c8ffd0',
    },
};

const october: ThemeDefinition = {
    id: 'october',
    label: 'Red October',
    hint: 'Cold red on black',
    scheme: 'dark',
    swatch: ['#1c0e12', '#e23b3b'],
    studio: {
        ground: '#12080a', header: '#190c10', panel: '#1c0e12', card: '#221216', selected: '#2d161c', segment: '#2d161c', line: '#4a2228',
        text: '#f6eee8', textMuted: '#cbb8b0', textFaint: '#a08078', textQuiet: '#856b65', textBody: '#eadfd6', textDim: '#5c4642',
        accent: '#e23b3b', accentLine: '#651c1e', ink: '#12080a', personInk: '#12080a', notice: '#ffc2b8', link: '#ff8a7a',
        inspector: '#170b0e', terminal: '#0a0506', dashed: '#5c2c34', track: '#211115', waitingSurface: '#261014', rowSelected: '#2a151a',
        rule: '#33181d', threadRule: '#2c151a', activeSurface: '#2a1115', splitter: '#835f65', waiting: '#f2cf4a',
        chip: '#3c1519', paneFocus: '#241317', grip: '#6c4148', ...darkStates,
        job: darkJob('#e23b3b'),
        codeKeyword: '#ff8a7a', codeString: '#199e70', codeNumber: '#c98500', codeName: '#3987e5', codeComment: '#a08078', diffAdded: '#251e1e', diffRemoved: '#32191c',
        series: SERIES_DARK,
    },
    midnight: {
        base: '#12080a', surface: '#1c0e12', elevated: '#261418', raised: '#32181e', input: '#0a0506', border: '#4a2228', borderSubtle: '#5c2c34', borderGlow: '#7a3a44',
        textPrimary: '#f6eee8', textSecondary: '#eadfd6', textBody: '#cbb8b0', textMuted: '#a08078', textSubdued: '#7a5e58', textDisabled: '#5c4642', textHint: '#7a5e58', textLabel: '#a08078',
        accent: '#e23b3b', accentBright: '#ff8a7a', accentGlow: '#ffc2b8',
    },
};

/** Every theme, in the order the Appearance menu lists them. */
export const THEMES: readonly ThemeDefinition[] = [graphite, oxide, paper, linen, slate, dusk, tide, bbs, phosphor, october];

/** What an app draws when nothing is saved: Graphite. */
export const DEFAULT_THEME_ID = 'graphite';
/** The light theme 'system' resolves to when the OS asks for light. */
export const DEFAULT_LIGHT_THEME_ID = 'light';
/** A stored choice that follows the OS: DEFAULT_THEME_ID or DEFAULT_LIGHT_THEME_ID. */
export const SYSTEM_THEME_ID = 'system';

/** findTheme is the theme with this id, or undefined. */
export function findTheme(id: string | null | undefined, themes: readonly ThemeDefinition[] = THEMES): ThemeDefinition | undefined {
    if (!id) return undefined;
    return themes.find((t) => t.id === id);
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** midnightVars is a midnight palette as the --m-* variables that apply it. */
export function midnightVars(palette: MidnightPalette): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(palette)) out[`--m-${kebab(k)}`] = v;
    return out;
}

/** themeVars is every variable a theme sets: --studio-* and --m-*. */
export function themeVars(theme: ThemeDefinition): Record<string, string> {
    return { ...studioThemeVars(theme.studio), ...midnightVars(theme.midnight) };
}

const block = (selector: string, theme: ThemeDefinition) => {
    const vars = Object.entries(themeVars(theme)).map(([k, v]) => `${k}:${v};`).join('');
    return `${selector}{color-scheme:${theme.scheme};${vars}}`;
};

export interface ThemeStylesheetOptions {
    themes?: readonly ThemeDefinition[];
    /** The dark theme a [data-theme="system"] element draws. Default graphite. */
    systemDark?: string;
    /** The light theme it draws when the OS prefers light. Default light (Paper). */
    systemLight?: string;
}

/**
 * themeStylesheet is the CSS for a list of themes: one rule per theme on
 * [data-theme="<id>"], so the attribute on <html> themes the page and the
 * attribute on any element themes just that subtree (a preview, a window).
 * [data-theme="system"] follows the OS's light/dark preference in CSS alone,
 * so it is right before any script runs.
 */
export function themeStylesheet(options: ThemeStylesheetOptions = {}): string {
    const themes = options.themes ?? THEMES;
    const rules = themes.map((t) => block(`[data-theme="${t.id}"]`, t));
    const dark = findTheme(options.systemDark ?? DEFAULT_THEME_ID, themes) ?? themes[0];
    const light = findTheme(options.systemLight ?? DEFAULT_LIGHT_THEME_ID, themes);
    if (dark) rules.push(block(`[data-theme="${SYSTEM_THEME_ID}"]`, dark));
    if (light) rules.push(`@media (prefers-color-scheme: light){${block(`[data-theme="${SYSTEM_THEME_ID}"]`, light)}}`);
    return rules.join('\n');
}
