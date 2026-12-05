// A three-pane workbench: TerminalSplit (studio dividers, the left pane
// collapsible), a TerminalTabView of query tabs over a terminal-look
// TerminalTable, and an inspector of TerminalTabViewSections (studio look)
// with a KeyValueList. Each pane is a flex container, so a pane's child
// takes `flex: 1` to fill it. Drag a divider, or focus one and use the arrow keys.
// Everything here is sample data.
//
//   node scripts/story-shots.mjs --story examples/workbench/story.tsx --out /tmp/shots --tailwind

import React, { useState } from 'react';
import {
    KeyValueList,
    ListRow,
    ListRows,
    StatusDot,
    TerminalButton,
    TerminalSplit,
    TerminalTabView,
    TerminalTabViewSection,
    TerminalTable,
    ThemeProvider,
    studio,
} from '../../src';
import type { TerminalTableColumn } from '../../src';

const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
const initialTheme = params.get('theme') ?? 'graphite';

interface Hit {
    id: string;
    at: string;
    level: string;
    service: string;
    message: string;
}

const HITS: Hit[] = [
    ['12:04:11', 'info', 'replicator', 'group g-2 began draining'],
    ['12:04:13', 'info', 'replicator', 'member m-5 caught up (lag 0)'],
    ['12:04:20', 'info', 'indexer', 'index orders.by_customer rebuilt in 3.2s'],
    ['12:05:02', 'error', 'gossip', 'member m-7 unreachable after 3 probes'],
    ['12:05:09', 'warn', 'replicator', 'failover g-3: m-8 is primary'],
    ['12:05:31', 'info', 'compactor', 'segment 1042 rewritten (18.2 MiB → 6.1 MiB)'],
    ['12:06:00', 'info', 'scheduler', 'snapshot orders@2026-12-05T12:06Z queued'],
    ['12:06:14', 'warn', 'api', 'tenant sample-lab at 93% of its key quota'],
    ['12:06:40', 'info', 'indexer', 'index events.by_type built in 11.8s'],
    ['12:07:02', 'info', 'replicator', 'member m-7 rejoined, catching up'],
].map(([at, level, service, message], i) => ({ id: `h${i}`, at, level, service, message }));

const COLUMNS: TerminalTableColumn<Hit>[] = [
    { key: 'at', label: 'time', width: 90 },
    { key: 'level', label: 'level', width: 70, render: (h) => <span style={{ color: h.level === 'error' ? studio.danger : h.level === 'warn' ? studio.warning : studio.textFaint }}>{h.level}</span> },
    { key: 'service', label: 'service', width: 110 },
    { key: 'message', label: 'message', truncate: true },
];

const SOURCES = ['events', 'orders', 'sessions', 'audit', 'metrics'];

const Workbench: React.FC = () => {
    const [sizes, setSizes] = useState([0.2, 0.55, 0.25]);
    const [sideOpen, setSideOpen] = useState(true);
    const [source, setSource] = useState('events');
    const [tab, setTab] = useState('tail');
    const [active, setActive] = useState<string>('h3');
    const hit = HITS.find((h) => h.id === active);

    const table = (rows: Hit[]) => <TerminalTable<Hit> columns={COLUMNS} rows={rows} rowKey={(h) => h.id} onRowClick={(h) => setActive(h.id)} stickyHeader maxHeight="100%" />;

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: studio.ground, color: studio.text, fontFamily: studio.font }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', background: studio.header, borderBottom: `1px solid ${studio.line}` }}>
                <TerminalButton size="small" variant="secondary" onClick={() => setSideOpen(!sideOpen)}>
                    {sideOpen ? 'Hide sources' : 'Show sources'}
                </TerminalButton>
                <span style={{ fontSize: 13, color: studio.textFaint }}>
                    TerminalSplit · sizes <span style={{ fontFamily: studio.mono, color: studio.text }}>{sizes.map((s) => s.toFixed(2)).join(' / ')}</span>
                </span>
            </div>
            {/* TerminalSplit has no size of its own: a grid parent stretches it both ways. */}
            <div style={{ flex: 1, minHeight: 0, display: 'grid' }}>
                <TerminalSplit look="studio" sizes={sizes} onSizesChange={setSizes} collapsed={[!sideOpen, false, false]} minSize={180} dividerLabels={['Resize the sources', 'Resize the inspector']}>
                    <div style={{ flex: 1, minWidth: 0, overflow: 'auto', background: studio.panel, padding: 12 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: studio.textQuiet, margin: '4px 4px 10px' }}>Sources</div>
                        <ListRows gap={6} label="Sources">
                            {SOURCES.map((s) => (
                                <ListRow key={s} dense titleMono title={s} subtitle={`${(s.length * 7) % 23 + 2} shards`} active={s === source} onClick={() => setSource(s)} />
                            ))}
                        </ListRows>
                    </div>
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        <TerminalTabView
                            position="top"
                            activeTab={tab}
                            onTabSelect={setTab}
                            tabs={[
                                { name: 'tail', label: `${source} · tail`, content: table(HITS) },
                                { name: 'errors', label: 'errors only', content: table(HITS.filter((h) => h.level !== 'info')), closeable: true },
                                { name: 'indexer', label: 'service = indexer', content: table(HITS.filter((h) => h.service === 'indexer')), closeable: true },
                            ]}
                        />
                    </div>
                    <div style={{ flex: 1, minWidth: 0, overflow: 'auto', background: studio.panel }}>
                        <TerminalTabViewSection
                            look="studio"
                            title="Event"
                            items={{
                                summary: { content: <div style={{ padding: '8px 16px' }}>{hit ? <KeyValueList items={[{ label: 'time', value: hit.at, mono: true }, { label: 'service', value: hit.service, mono: true }, { label: 'level', value: <StatusDot color={hit.level === 'error' ? studio.danger : hit.level === 'warn' ? studio.warning : studio.info} label={hit.level} labelTone="text" size={7} /> }]} /> : null}</div> },
                                message: { content: <p style={{ margin: 0, padding: '4px 16px 8px', fontFamily: studio.mono, fontSize: 12, lineHeight: 1.6, color: studio.textMuted }}>{hit?.message}</p> },
                            }}
                        />
                        <TerminalTabViewSection
                            look="studio"
                            depth={1}
                            title="Related"
                            count={2}
                            items={{
                                a: { content: <div style={{ padding: '2px 16px', fontSize: 12, color: studio.textMuted }}>m-7 rejoined at 12:07:02</div> },
                                b: { content: <div style={{ padding: '2px 16px', fontSize: 12, color: studio.textMuted }}>failover g-3 at 12:05:09</div> },
                            }}
                        />
                    </div>
                </TerminalSplit>
            </div>
        </div>
    );
};

export default (
    <ThemeProvider choice={{ defaultThemeId: initialTheme, storageKey: null }}>
        <Workbench />
    </ThemeProvider>
);
