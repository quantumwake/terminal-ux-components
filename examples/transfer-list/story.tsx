// TerminalTransferList over a server-style paged source: a filter bar, a
// paged TerminalTable of 240 people on the left, the chosen list on the
// right, and "add all matching" resolving asynchronously. Selection
// survives paging because the host keeps the same Set. Everything here is
// sample data.
//
//   node scripts/story-shots.mjs --story examples/transfer-list/story.tsx --out /tmp/shots --tailwind

import React, { useMemo, useState } from 'react';
import { ContentPanel, TerminalInput, TerminalTransferList, ThemeProvider, studio } from '../../src';
import type { TerminalTransferListItem } from '../../src';

const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
const initialTheme = params.get('theme') ?? 'graphite';

interface Person {
    id: string;
    name: string;
    email: string;
    team: string;
}

const FIRST = ['Ada', 'Alan', 'Grace', 'Edsger', 'Barbara', 'Donald', 'Margaret', 'Ken', 'Frances', 'Dennis', 'Radia', 'John'];
const LAST = ['Lovelace', 'Turing', 'Hopper', 'Dijkstra', 'Liskov', 'Knuth', 'Hamilton', 'Thompson', 'Allen', 'Ritchie', 'Perlman', 'Backus'];
const TEAMS = ['platform', 'storage', 'billing', 'identity'];
const PEOPLE: Person[] = Array.from({ length: 240 }, (_, i) => {
    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 5) % LAST.length];
    return { id: `p${i + 1}`, name: `${first} ${last}`, email: `${first}.${last}${i + 1}@example.com`.toLowerCase(), team: TEAMS[i % TEAMS.length] };
});

const item = (p: Person): Omit<TerminalTransferListItem, 'key'> => ({ label: p.name, sublabel: p.email, meta: p.team });

const Transfer: React.FC = () => {
    const [q, setQ] = useState('');
    const [page, setPage] = useState(0);
    const pageSize = 10;
    const [selected, setSelected] = useState<Set<string>>(() => new Set(['p2', 'p5']));
    const [chosen, setChosen] = useState<TerminalTransferListItem[]>(() => PEOPLE.slice(0, 3).map((p) => ({ key: p.id, ...item(p) })));

    const matching = useMemo(() => PEOPLE.filter((p) => `${p.name} ${p.email} ${p.team}`.toLowerCase().includes(q.toLowerCase())), [q]);
    const rows = matching.slice(page * pageSize, (page + 1) * pageSize);

    return (
        <div style={{ minHeight: '100vh', boxSizing: 'border-box', padding: 24, background: studio.ground, color: studio.text, fontFamily: studio.font }}>
            <ContentPanel title="Add people to the storage on-call rotation" subtitle="Pick on any page; the selection follows you. “Add all matching” resolves the whole filter.">
                <TerminalTransferList<Person>
                    height="30rem"
                    filterBar={
                        <TerminalInput
                            size="small"
                            value={q}
                            onChange={(e) => {
                                setQ(e.target.value);
                                setPage(0);
                            }}
                            placeholder="Filter by name, email or team…"
                        />
                    }
                    table={{
                        columns: [
                            { key: 'name', label: 'Name' },
                            { key: 'team', label: 'Team', width: 90 },
                        ],
                        rows,
                        rowKey: (p) => p.id,
                        page,
                        pageSize,
                        total: matching.length,
                        onPageChange: setPage,
                    }}
                    toItem={item}
                    selectedKeys={selected}
                    onSelectedKeysChange={setSelected}
                    chosen={chosen}
                    onChosenChange={setChosen}
                    onAddAllMatching={async () => {
                        await new Promise((r) => setTimeout(r, 300));
                        return matching.map((p) => ({ key: p.id, ...item(p) }));
                    }}
                />
            </ContentPanel>
        </div>
    );
};

export default (
    <ThemeProvider choice={{ defaultThemeId: initialTheme, storageKey: null }}>
        <Transfer />
    </ThemeProvider>
);
