// The whole console shell in one page: top menu, side menu, a dashboard of
// panels, floating windows, and the status bar with the theme switch.
// scripts/story-shots.mjs shoots it in every theme (?theme=<id>) at desktop
// and phone widths. Everything here is sample data; no product address,
// account or key belongs in an example.

import React, { useState } from 'react';
import { Activity, Boxes, Database, FileText, Gauge, KeyRound, LayoutDashboard, ListTree, Network, ScrollText, Settings, Users } from 'lucide-react';
import { ThemeProvider } from '../../src/theme/ThemeProvider';
import { studio, radius } from '../../src/theme/studio';
import { AppShell } from '../../src/components/AppShell';
import { TopMenu } from '../../src/components/TopMenu';
import { SideMenu } from '../../src/components/SideMenu';
import { StatusBar } from '../../src/components/StatusBar';
import { ContentPanel, PanelGrid } from '../../src/components/ContentPanel';
import { Window, WindowManager } from '../../src/components/Window';
import { ThemeSwitch } from '../../src/components/ThemeSwitch';

const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
const initialTheme = params.get('theme') ?? 'graphite';

const icon = (I: React.ComponentType<{ size?: number }>) => <I size={16} />;

const GROUPS = [
    {
        id: 'data',
        items: [
            { id: 'overview', label: 'Overview', icon: icon(LayoutDashboard) },
            { id: 'namespaces', label: 'Namespaces', icon: icon(Database), badge: 42 },
            { id: 'indexes', label: 'Indexes', icon: icon(ListTree) },
        ],
    },
    {
        id: 'cluster',
        label: 'Cluster',
        collapsible: true,
        items: [
            { id: 'nodes', label: 'Nodes', icon: icon(Boxes) },
            { id: 'groups', label: 'Replication groups', icon: icon(Network) },
            { id: 'events', label: 'Events', icon: icon(ScrollText), badge: 3 },
        ],
    },
    {
        id: 'admin',
        label: 'Admin',
        collapsible: true,
        items: [
            { id: 'tenants', label: 'Tenants', icon: icon(Users) },
            { id: 'keys', label: 'Keys', icon: icon(KeyRound) },
            { id: 'settings', label: 'Settings', icon: icon(Settings), disabled: true },
        ],
    },
];

// A state as the style guide draws one: dot plus word, never colour alone.
const State: React.FC<{ tone: 'success' | 'warning' | 'danger' | 'info'; children: React.ReactNode }> = ({ tone, children }) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: studio.textMuted }}>
        <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: radius('50%'), background: studio[tone] }} />
        {children}
    </span>
);

const Stat: React.FC<{ label: string; value: string; note: React.ReactNode }> = ({ label, value, note }) => (
    <ContentPanel span={3} padding="10px 14px 14px">
        <div style={{ fontSize: 11, color: studio.textQuiet, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
        <div style={{ fontSize: 24, fontWeight: 600, fontFamily: studio.mono, marginTop: 6 }}>{value}</div>
        <div style={{ marginTop: 6 }}>{note}</div>
    </ContentPanel>
);

const TIERS = [
    { name: 'Memory', value: 38 },
    { name: 'Disk', value: 31 },
    { name: 'Object store', value: 22 },
    { name: 'Archive', value: 9 },
];

// The data-viz palette in use: one stacked bar, 2px gaps between segments,
// a legend with every value written out (style guide, "Data visualisation").
const StorageBar: React.FC = () => (
    <div>
        <div role="img" aria-label={TIERS.map((t) => `${t.name} ${t.value}%`).join(', ')} style={{ display: 'flex', gap: 2, height: 14 }}>
            {TIERS.map((t, i) => (
                <span key={t.name} style={{ flex: t.value, background: studio.series[i], borderRadius: radius(3) }} />
            ))}
        </div>
        <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 8 }}>
            {TIERS.map((t, i) => (
                <li key={t.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: studio.textMuted }}>
                    <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: radius(2), background: studio.series[i] }} />
                    {t.name}
                    <span style={{ marginLeft: 'auto', fontFamily: studio.mono, color: studio.text }}>{t.value}%</span>
                </li>
            ))}
        </ul>
    </div>
);

const ROWS = [
    { name: 'orders', group: 'g-1', size: '4.2 GiB', state: <State tone="success">Active</State> },
    { name: 'events', group: 'g-2', size: '18.9 GiB', state: <State tone="warning">Draining</State> },
    { name: 'sessions', group: 'g-1', size: '612 MiB', state: <State tone="success">Active</State> },
    { name: 'audit', group: 'g-3', size: '2.1 GiB', state: <State tone="danger">Unreachable</State> },
];

const Table: React.FC = () => (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
            <tr>
                {['Namespace', 'Group', 'Size', 'State'].map((h) => (
                    <th key={h} style={{ textAlign: 'left', fontWeight: 500, fontSize: 11, color: studio.textQuiet, padding: '6px 14px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {h}
                    </th>
                ))}
            </tr>
        </thead>
        <tbody>
            {ROWS.map((r, i) => (
                <tr key={r.name} style={{ background: i === 1 ? studio.rowSelected : undefined, boxShadow: `inset 0 1px 0 ${studio.rule}` }}>
                    <td style={{ padding: '7px 14px', fontFamily: studio.mono }}>{r.name}</td>
                    <td style={{ padding: '7px 14px', color: studio.textMuted }}>{r.group}</td>
                    <td style={{ padding: '7px 14px', fontFamily: studio.mono, color: studio.textMuted }}>{r.size}</td>
                    <td style={{ padding: '7px 14px' }}>{r.state}</td>
                </tr>
            ))}
        </tbody>
    </table>
);

const LOG = ['12:04:11 group g-2 began draining', '12:04:13 member m-5 caught up (lag 0)', '12:04:20 index orders.by_customer rebuilt', '12:05:02 member m-7 unreachable', '12:05:09 failover g-3: m-8 is primary'];

const IconButton: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <button type="button" aria-label={label} title={label} className="tux-icon-btn tux-focus" style={{ display: 'inline-flex', padding: 5, border: 0, borderRadius: radius(6), background: 'transparent', color: studio.textFaint, cursor: 'pointer' }}>
        {children}
    </button>
);

const Shell: React.FC = () => {
    const [section, setSection] = useState('overview');
    const [top, setTop] = useState('console');
    const [logOpen, setLogOpen] = useState(true);
    return (
        <AppShell
            height="100vh"
            top={
                <TopMenu
                    brand={{ mark: 'Q', name: 'Console' }}
                    items={[
                        { id: 'console', label: 'Console' },
                        { id: 'query', label: 'Query' },
                        { id: 'docs', label: 'Docs', icon: <FileText size={14} /> },
                    ]}
                    current={top}
                    onNavigate={(id) => setTop(id)}
                    trailing={
                        <>
                            <ThemeSwitch />
                            <span aria-label="Signed in as Ada" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: radius('50%'), background: studio.job.person, color: studio.personInk, fontSize: 11, fontWeight: 600 }}>
                                AL
                            </span>
                        </>
                    }
                />
            }
            side={<SideMenu groups={GROUPS} current={section} onSelect={(id) => setSection(id)} />}
            status={
                <StatusBar
                    connection={{ state: 'connected', label: 'Connected · 3 nodes' }}
                    org="example-org"
                    user="ada"
                    segments={[{ id: 'latency', label: 'p99', value: '4.1 ms', optional: true }]}
                    theme={<ThemeSwitch variant="label" placement="above" />}
                    version="v0.16.0"
                />
            }
        >
            <WindowManager>
                <div className="tux-scroll" style={{ height: '100%', overflow: 'auto' }}>
                    <PanelGrid>
                        <Stat label="Namespaces" value="42" note={<State tone="success">All replicated</State>} />
                        <Stat label="Writes / s" value="1,284" note={<span style={{ fontSize: 12, color: studio.textFaint }}>+6% on the hour</span>} />
                        <Stat label="Nodes" value="3 / 3" note={<State tone="info">One draining</State>} />
                        <Stat label="Alerts" value="1" note={<State tone="danger">Member unreachable</State>} />
                        <ContentPanel
                            span={8}
                            title="Namespaces"
                            subtitle="Largest first"
                            padding={0}
                            actions={
                                <>
                                    <IconButton label="Refresh"><Activity size={15} /></IconButton>
                                    <IconButton label="Settings"><Settings size={15} /></IconButton>
                                </>
                            }
                            footer="4 of 42"
                        >
                            <div style={{ overflowX: 'auto', marginTop: 8 }}>
                                <Table />
                            </div>
                        </ContentPanel>
                        <ContentPanel span={4} title="Storage by tier" actions={<IconButton label="Details"><Gauge size={15} /></IconButton>}>
                            <StorageBar />
                        </ContentPanel>
                    </PanelGrid>
                </div>
                {logOpen ? (
                    <Window id="log" title="Event tail" icon={<ScrollText size={14} />} defaultRect={{ x: 24, y: 440, width: 520, height: 200 }} onClose={() => setLogOpen(false)} padding="8px 12px">
                        <pre style={{ margin: 0, fontFamily: studio.mono, fontSize: 12, lineHeight: 1.6, color: studio.textMuted, whiteSpace: 'pre-wrap' }}>{LOG.join('\n')}</pre>
                    </Window>
                ) : null}
                <Window id="inspector" title="Inspector · orders" defaultRect={{ x: 580, y: 470, width: 300, height: 170 }} padding="10px 12px">
                    <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 12px', fontSize: 12 }}>
                        <dt style={{ color: studio.textQuiet }}>group</dt><dd style={{ margin: 0, fontFamily: studio.mono }}>g-1</dd>
                        <dt style={{ color: studio.textQuiet }}>primary</dt><dd style={{ margin: 0, fontFamily: studio.mono }}>m-1</dd>
                        <dt style={{ color: studio.textQuiet }}>replicas</dt><dd style={{ margin: 0, fontFamily: studio.mono }}>m-2, m-3</dd>
                    </dl>
                </Window>
            </WindowManager>
        </AppShell>
    );
};

export default (
    <ThemeProvider choice={{ defaultThemeId: initialTheme, storageKey: null, allowSystem: true }}>
        <Shell />
    </ThemeProvider>
);
