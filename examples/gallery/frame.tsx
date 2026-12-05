// One example, alone on a page: frame.html?story=<id>&theme=<id>. The
// gallery shows it in an iframe, so every story keeps the whole document to
// itself (data-theme on <html>, 100vh layouts, portals), exactly as it does
// under scripts/story-shots.mjs. Open it directly for a full-window view.

import './frame.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, TerminalErrorBoundary, studio } from '../../src';
import { findExample } from './catalog';

const MODULES = import.meta.glob('../*/story.tsx') as Record<string, () => Promise<{ default: React.ReactElement | React.ComponentType }>>;

const params = new URLSearchParams(window.location.search);
const id = params.get('story') ?? '';
const theme = params.get('theme') ?? 'graphite';
const example = findExample(id);
const load = MODULES[`../${id}/story.tsx`];

const Message: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div style={{ padding: 24, fontFamily: studio.font, fontSize: 14, color: studio.textMuted }}>{children}</div>
);

async function main() {
    const root = createRoot(document.getElementById('story')!);
    // Gate stories have no provider of their own: this one gives every story
    // the chosen theme's variables and data-theme. A story with its own
    // <ThemeProvider choice> reads the same ?theme= and agrees with it.
    const frame = (child: React.ReactNode) => (
        <ThemeProvider choice={{ defaultThemeId: theme, storageKey: null }}>
            <TerminalErrorBoundary label={example?.title ?? id}>{child}</TerminalErrorBoundary>
        </ThemeProvider>
    );
    if (!example || !load) {
        root.render(frame(<Message>No example called “{id}”.</Message>));
        return;
    }
    document.title = `${example.title} · terminal-ux-components`;
    const mod = await load();
    const Story = mod.default;
    const story = React.isValidElement(Story) ? Story : React.createElement(Story as React.ComponentType);
    root.render(frame(example.layout === 'full' ? story : <div style={{ boxSizing: 'border-box', minHeight: '100%', padding: 24 }}>{story}</div>));
}

main();
