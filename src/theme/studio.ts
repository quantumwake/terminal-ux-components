// Studio tokens from the app v2 mockups (docs/design/mockups/app-v2).
// Components that draw those screens read these values directly, so a
// missing Tailwind colour cannot drift them.
//
// Each colour is a CSS variable (--studio-<name>) whose fallback is the
// dark (Oxide) value, so a page that sets no variables draws exactly as
// before, and a theme is the variables set on an ancestor (studioThemeVars).

type Palette = {
    ground: string;
    header: string;
    panel: string;
    card: string;
    // A picked row (board 4's selected shell).
    selected: string;
    // The selected segment of a segmented control (the header nav, a tab
    // strip), on the track. Its own token, so a light theme can make it
    // stand off the track while cards keep selected.
    segment: string;
    line: string;
    text: string;
    textMuted: string;
    textFaint: string;
    textQuiet: string;
    // A post's body text (board 1).
    textBody: string;
    // The faintest text: positions, an inactive chevron.
    textDim: string;
    accent: string;
    // The border of something waiting on you, or with no objective.
    accentLine: string;
    // Text on an accent or person-green fill.
    ink: string;
    personInk: string;
    notice: string;
    link: string;
    inspector: string;
    terminal: string;
    dashed: string;
    // A segmented control's track, a milestone strip.
    track: string;
    // A row waiting on you (RailList).
    waitingSurface: string;
    // The picked row of a table, and a table's row rule.
    rowSelected: string;
    rule: string;
    // A thread's reply rule.
    threadRule: string;
    // A workflow row that is on.
    activeSurface: string;
    // A splitter's line between panes at rest: at least 3:1 against every
    // surface a divider sits between (statefs.ai v3-3). Not the pane grip
    // icon's colour, which hosts set as --studio-grip.
    splitter: string;
    // An agent waiting on a person (an approval, a review): the state that
    // asks for you, so it is its own colour, apart from the accent.
    waiting: string;
    // A chip on the header (an organization, a count), tinted toward the accent.
    chip: string;
    // A pane that holds focus, a shade off the panel.
    paneFocus: string;
    // A pane's grip icon (TerminalSplit's handle).
    grip: string;
    // States (style guide, "States"). Each ships with an icon or a word,
    // never colour alone, and none is reused as a chart series.
    danger: string;
    warning: string;
    success: string;
    info: string;
    // Code (CodeEditor) and text diffs (TextDiff), added in 0.24.0. Each
    // code colour is at least 4.5:1 on ground, panel and card; a diff
    // surface keeps text at 7:1. Optional in the type, so a palette written
    // before 0.24.0 still compiles; such a palette draws Oxide's values.
    codeKeyword?: string;
    codeString?: string;
    codeNumber?: string;
    codeName?: string;
    codeComment?: string;
    diffAdded?: string;
    diffRemoved?: string;
    job: {
        coordinator: string;
        builder: string;
        reviewer: string;
        security: string;
        person: string;
    };
    // The categorical chart colours, in their fixed order (style guide,
    // "Data visualisation"): series[0] is always the first series. Eight
    // hues; a ninth series folds into "Other".
    series: string[];
};

// The dark (Oxide) palette: the values every board was drawn with.
export const studioDark: Palette = {
    ground: '#0f0e0d',
    header: '#141210',
    panel: '#151311',
    card: '#1a1714',
    selected: '#2b2520',
    segment: '#2b2520',
    line: '#2a2622',
    text: '#ece6df',
    textMuted: '#c9c0b6',
    textFaint: '#a39a90',
    textQuiet: '#938b82',
    textBody: '#e2dbd2',
    textDim: '#6a6158',
    accent: '#e8743b',
    accentLine: '#6a3e22',
    ink: '#160d07',
    personInk: '#0d1a0c',
    notice: '#f3d2b0',
    link: '#f0a070',
    inspector: '#131110',
    terminal: '#0a0908',
    dashed: '#3a342e',
    track: '#1c1a17',
    waitingSurface: '#1a1612',
    rowSelected: '#221d19',
    rule: '#221f1b',
    threadRule: '#1d1a17',
    activeSurface: '#1f1a16',
    splitter: '#7d7369',
    waiting: '#f2cf4a',
    chip: '#2a1d14',
    paneFocus: '#1c1916',
    grip: '#5a524a',
    danger: '#e5534b',
    warning: '#e5a83b',
    success: '#4cc38a',
    info: '#6ea8d9',
    codeKeyword: '#f0a070',
    codeString: '#199e70',
    codeNumber: '#c98500',
    codeName: '#3987e5',
    codeComment: '#a39a90',
    diffAdded: '#24382a',
    diffRemoved: '#43231f',
    job: {
        coordinator: '#f2b35b',
        builder: '#e8743b',
        reviewer: '#6ea8d9',
        security: '#c79bd8',
        person: '#9fd39b',
    },
    series: ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300', '#9085e9', '#e66767'],
};

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

// varName is a token's CSS variable: textMuted is --studio-text-muted,
// job.reviewer is --studio-job-reviewer, and series.0 (the first chart
// colour) is --studio-series-1.
export function varName(token: string): string {
    const parts = token.split('.');
    if (parts[0] === 'series' && parts.length === 2) return `--studio-series-${Number(parts[1]) + 1}`;
    return `--studio-${parts.map(kebab).join('-')}`;
}

const asVar = (token: string, fallback: string) => `var(${varName(token)}, ${fallback})`;

const colours = Object.fromEntries(
    Object.entries(studioDark)
        .filter(([, v]) => typeof v === 'string')
        .map(([k, v]) => [k, asVar(k, v as string)]),
) as Required<Omit<Palette, 'job' | 'series'>>;

const job = Object.fromEntries(
    Object.entries(studioDark.job).map(([k, v]) => [k, asVar(`job.${k}`, v)]),
) as Palette['job'];

const series = studioDark.series.map((v, i) => asVar(`series.${i}`, v));

export const studio = {
    ...colours,
    job,
    series,
    font: '"IBM Plex Sans", sans-serif',
    mono: '"IBM Plex Mono", monospace',
} as const;

export type StudioTokens = typeof studio;

// studioThemeVars is a palette as the CSS variables that apply it: set them
// on :root (or any ancestor) and every Studio component below takes them.
export function studioThemeVars(palette: Palette): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(palette)) {
        if (typeof v !== 'string') continue;
        out[varName(k)] = v;
    }
    for (const [k, v] of Object.entries(palette.job)) out[varName(`job.${k}`)] = v;
    palette.series.forEach((v, i) => {
        out[varName(`series.${i}`)] = v;
    });
    return out;
}

export type StudioPalette = Palette;

// radius is a corner as drawn: its size scaled by --studio-radius, which a
// host sets to 0 for straight edges (statefs.ai v3-2) and leaves unset for
// today's corners. One variable switches every corner at once.
export function radius(size: number | string): string {
    const v = typeof size === 'number' ? `${size}px` : size;
    return `calc(var(--studio-radius, 1) * ${v})`;
}
