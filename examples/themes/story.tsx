// All ten themes side by side. Each tile is a ThemeScope (data-theme on its
// own box), so one page shows every palette at once: the background ladder
// (ground → panel → card), text steps, the accent, state dots, buttons, a
// list row and the eight chart series. Everything here is sample data.
//
//   node scripts/story-shots.mjs --story examples/themes/story.tsx --out /tmp/shots --themes graphite --widths 1440x900

import React from 'react';
import { ListRow, PersonBadge, StatusDot, TerminalButton, THEMES, ThemeProvider, ThemeScope, radius, studio } from '../../src';

const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
const initialTheme = params.get('theme') ?? 'graphite';

const Tile: React.FC<{ id: string; label: string; hint: string }> = ({ id, label, hint }) => (
    <ThemeScope themeId={id} style={{ borderRadius: radius(10), overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: studio.font }}>
        <div style={{ background: studio.header, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: `1px solid ${studio.line}` }}>
            <span style={{ width: 20, height: 20, borderRadius: radius(5), background: studio.accent, color: studio.ink, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontFamily: studio.mono, fontSize: 11, fontWeight: 700 }}>
                Q
            </span>
            <span style={{ fontSize: 13, fontWeight: 600, color: studio.text }}>{label}</span>
            <span style={{ marginLeft: 'auto', fontFamily: studio.mono, fontSize: 11, color: studio.textQuiet }}>{id}</span>
        </div>
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
            <div style={{ fontSize: 12, color: studio.textFaint }}>{hint}</div>
            <div style={{ background: studio.panel, borderRadius: radius(8), padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: studio.textQuiet }}>Writes / s</div>
                <div style={{ fontFamily: studio.mono, fontSize: 20, fontWeight: 600, color: studio.text }}>1,284</div>
                <div style={{ display: 'flex', gap: 2, height: 6 }}>
                    {studio.series.map((c, i) => (
                        <span key={i} style={{ flex: 1, background: c, borderRadius: radius(2) }} />
                    ))}
                </div>
            </div>
            <ListRow dense leading={<PersonBadge glyph="AL" size={26} />} title="Ada Lovelace" subtitle="ada@example.com" meta="Owner" />
            <ListRow dense expanded title="reviewers" subtitle="2 seats · 2 namespaces" onClick={() => {}}
                details={<div style={{ fontSize: 12, color: studio.textMuted }}>carol, coder · write on release-notes</div>} />
            <ListRow dense expanded={false} title="writers" subtitle="2 seats · 1 namespace" onClick={() => {}} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', fontSize: 12 }}>
                <StatusDot color={studio.success} label="Active" labelTone="text" size={7} />
                <StatusDot color={studio.warning} label="Draining" labelTone="text" size={7} />
                <StatusDot color={studio.danger} label="Down" labelTone="text" size={7} />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                <TerminalButton size="small" variant="primary">Save</TerminalButton>
                <TerminalButton size="small" variant="secondary">Cancel</TerminalButton>
            </div>
        </div>
    </ThemeScope>
);

const Grid: React.FC = () => (
    <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: 24, background: '#0b0b0c', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))', gap: 16, alignContent: 'start' }}>
        {THEMES.map((t) => (
            <Tile key={t.id} id={t.id} label={t.label} hint={t.hint} />
        ))}
    </div>
);

export default (
    <ThemeProvider choice={{ defaultThemeId: initialTheme, storageKey: null }}>
        <Grid />
    </ThemeProvider>
);
