// The README's hero: a realistic console built only from this library.
// AppShell + TopMenu + SideMenu + StatusBar, a PageHeader, StatTiles, a
// studio-look TerminalTable with selection, sorting and paging, a settings
// panel of Terminal* form controls, and a confirmation dialog behind
// "Delete". Everything here is sample data.
//
//   node scripts/story-shots.mjs --story examples/showcase/story.tsx --out /tmp/shots --tailwind
//   ... --click 'button:has-text("Delete")' --suffix dialog
//
// Reads ?theme=<id>, as every story does.

import React, { useMemo, useState } from 'react';
import { Archive, Boxes, Database, KeyRound, LayoutDashboard, ListTree, Network, Plus, ScrollText, Settings, Users } from 'lucide-react';
import {
    AppShell,
    ContentPanel,
    PageHeader,
    PanelGrid,
    SideMenu,
    StatTile,
    StatusBar,
    StatusDot,
    TerminalButton,
    TerminalDialog,
    TerminalInput,
    TerminalLabel,
    TerminalMeter,
    TerminalSelect,
    TerminalTable,
    TerminalToggle,
    ThemeProvider,
    ThemeSwitch,
    TopMenu,
    studio,
} from '../../src';
import type { TerminalTableColumn, TerminalTableSort } from '../../src';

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
            { id: 'archive', label: 'Archive', icon: icon(Archive) },
        ],
    },
    {
        id: 'cluster',
        label: 'Cluster',
        items: [
            { id: 'nodes', label: 'Nodes', icon: icon(Boxes) },
            { id: 'groups', label: 'Replication groups', icon: icon(Network) },
            { id: 'events', label: 'Events', icon: icon(ScrollText), badge: 3 },
        ],
    },
    {
        id: 'admin',
        label: 'Admin',
        items: [
            { id: 'tenants', label: 'Tenants', icon: icon(Users) },
            { id: 'keys', label: 'API keys', icon: icon(KeyRound) },
            { id: 'settings', label: 'Settings', icon: icon(Settings) },
        ],
    },
];

type Tone = 'success' | 'warning' | 'danger' | 'info';
interface Row {
    id: string;
    name: string;
    group: string;
    records: number;
    size: string;
    state: [Tone, string];
}

const NAMES = ['orders', 'events', 'sessions', 'audit', 'invoices', 'customers', 'carts', 'metrics', 'webhooks', 'exports', 'notifications', 'search-cache', 'payments', 'refunds', 'shipments', 'ledgers', 'profiles', 'catalog'];
const STATES: [Tone, string][] = [['success', 'Active'], ['success', 'Active'], ['warning', 'Draining'], ['success', 'Active'], ['danger', 'Unreachable'], ['info', 'Indexing']];
const ROWS: Row[] = NAMES.map((name, i) => ({
    id: `ns-${i + 1}`,
    name,
    group: `g-${(i % 3) + 1}`,
    records: Math.round(1_200_000 / (i + 1.3)) * 7,
    size: `${(18.9 / (i + 1) + 0.2).toFixed(1)} GiB`,
    state: STATES[i % STATES.length],
}));

const COLUMNS: TerminalTableColumn<Row>[] = [
    { key: 'name', label: 'Namespace', mono: true, sortable: true },
    { key: 'group', label: 'Group', mono: true },
    { key: 'records', label: 'Records', align: 'right', mono: true, sortable: true, render: (r) => r.records.toLocaleString('en-US') },
    { key: 'size', label: 'Size', align: 'right', mono: true },
    { key: 'state', label: 'State', render: (r) => <StatusDot color={studio[r.state[0]]} label={r.state[1]} labelTone="text" size={7} /> },
];

const Console: React.FC = () => {
    const [section, setSection] = useState('namespaces');
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(8);
    const [sort, setSort] = useState<TerminalTableSort>({ key: 'records', direction: 'desc' });
    const [selected, setSelected] = useState<Set<string>>(() => new Set(['ns-2', 'ns-4']));
    const [confirming, setConfirming] = useState(false);
    const [name, setName] = useState('orders');
    const [tier, setTier] = useState('disk');
    const [replicate, setReplicate] = useState(true);
    const [compact, setCompact] = useState(false);

    const sorted = useMemo(() => {
        const out = [...ROWS].sort((a, b) => {
            const av = a[sort.key as keyof Row];
            const bv = b[sort.key as keyof Row];
            return (av < bv ? -1 : av > bv ? 1 : 0) * (sort.direction === 'asc' ? 1 : -1);
        });
        return out;
    }, [sort]);
    const rows = sorted.slice(page * pageSize, (page + 1) * pageSize);

    return (
        <AppShell
            height="100vh"
            top={
                <TopMenu
                    brand={{ mark: 'Q', name: 'Console' }}
                    organization="example-org"
                    organizations={[{ id: 'example-org', label: 'Example Org', hint: 'Owner' }]}
                    onOrganization={() => {}}
                    items={[
                        { id: 'console', label: 'Console' },
                        { id: 'query', label: 'Query' },
                        { id: 'docs', label: 'Docs' },
                    ]}
                    current="console"
                    onNavigate={() => {}}
                    trailing={<ThemeSwitch />}
                    person={{ name: 'Ada Lovelace', role: 'Owner', initials: 'AL' }}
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
                    version="v1.4.0"
                />
            }
        >
            <div className="tux-scroll" style={{ height: '100%', overflow: 'auto' }}>
                <PageHeader
                    title="Namespaces"
                    description="Every namespace in this organization, largest first. Select rows to act on several at once."
                    actions={
                        <>
                            <TerminalButton variant="secondary" disabled={selected.size === 0} onClick={() => setConfirming(true)}>
                                Delete {selected.size || ''}
                            </TerminalButton>
                            <TerminalButton variant="primary" icon={<Plus size={14} />}>
                                Create namespace
                            </TerminalButton>
                        </>
                    }
                />
                <PanelGrid padding="8px 24px 24px">
                    <StatTile label="Namespaces" value="42" note={<StatusDot color={studio.success} label="All replicated" labelTone="text" size={7} />} />
                    <StatTile label="Writes / s" value="1,284" delta={{ value: '+6%', direction: 'up', tone: 'success', period: 'this hour' }} />
                    <StatTile label="Storage" value="61.4" unit="GiB" delta={{ value: '+2.3 GiB', direction: 'up', tone: 'neutral', period: 'today' }} />
                    <StatTile label="Alerts" value="1" delta={{ value: '+1', direction: 'up', tone: 'danger', period: 'since 12:00' }} />
                    <ContentPanel span={8} title="All namespaces" subtitle={`${ROWS.length} total`} padding={0}>
                        <TerminalTable<Row>
                            look="studio"
                            framed={false}
                            columns={COLUMNS}
                            rows={rows}
                            rowKey={(r) => r.id}
                            activeKey="ns-1"
                            sort={sort}
                            onSortChange={setSort}
                            selectedKeys={selected}
                            onSelectionChange={setSelected}
                            page={page}
                            pageSize={pageSize}
                            total={ROWS.length}
                            onPageChange={setPage}
                            pageSizeOptions={[8, 16, 24]}
                            onPageSizeChange={setPageSize}
                        />
                    </ContentPanel>
                    <ContentPanel span={4} title="Namespace settings" subtitle="orders · g-1">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                            <div>
                                <TerminalLabel htmlFor="ns-name">Name</TerminalLabel>
                                <TerminalInput name="ns-name" value={name} onChange={(e) => setName(e.target.value)} />
                            </div>
                            <div>
                                <TerminalLabel>Storage tier</TerminalLabel>
                                <TerminalSelect
                                    value={tier}
                                    onChange={setTier}
                                    options={[
                                        { value: 'memory', label: 'Memory' },
                                        { value: 'disk', label: 'Disk' },
                                        { value: 'object', label: 'Object store' },
                                        { value: 'glacier', label: 'Archive', disabled: true, hint: 'coming soon' },
                                    ]}
                                />
                            </div>
                            <TerminalToggle label="Replicate" description="Keep three copies across the group." checked={replicate} onChange={setReplicate} />
                            <TerminalToggle label="Compact nightly" description="Rewrite segments at 02:00 UTC." checked={compact} onChange={setCompact} />
                            <TerminalMeter label="Disk" value={0.72} caption="4.2 / 5.8 GiB" threshold={0.85} />
                            <TerminalMeter label="Memory" value={0.91} caption="7.3 / 8 GiB" threshold={0.85} />
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                                <TerminalButton variant="secondary">Reset</TerminalButton>
                                <TerminalButton variant="primary">Save</TerminalButton>
                            </div>
                        </div>
                    </ContentPanel>
                </PanelGrid>
            </div>
            <TerminalDialog isOpen={confirming} onClose={() => setConfirming(false)} title={`Delete ${selected.size} namespaces?`} width="30rem">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 13, color: studio.textMuted }}>
                    <p style={{ margin: 0 }}>
                        <span style={{ fontFamily: studio.mono, color: studio.text }}>events</span> and <span style={{ fontFamily: studio.mono, color: studio.text }}>audit</span> and
                        every record in them will be removed. Snapshots older than 7 days are kept. This cannot be undone.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <TerminalButton variant="secondary" onClick={() => setConfirming(false)}>Cancel</TerminalButton>
                        <TerminalButton variant="danger" onClick={() => setConfirming(false)}>Delete namespaces</TerminalButton>
                    </div>
                </div>
            </TerminalDialog>
        </AppShell>
    );
};

export default (
    <ThemeProvider choice={{ defaultThemeId: initialTheme, storageKey: null }}>
        <Console />
    </ThemeProvider>
);
