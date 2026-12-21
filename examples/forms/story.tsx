// Every form control, wired to state: inputs, selects, the headless
// dropdown and autocomplete, tags, checkboxes, toggles (stacked, switches in
// one column), a slider, a file picker, meters, a show-once secret and the
// button variants. The Terminal* controls draw with the host's Tailwind
// (midnight-* mapped to --m-*), so shoot it with --tailwind.
//
//   node scripts/story-shots.mjs --story examples/forms/story.tsx --out /tmp/shots --tailwind

import React, { useState } from 'react';
import { Search } from 'lucide-react';
import {
    ContentPanel,
    PanelGrid,
    TerminalAutocomplete,
    TerminalButton,
    TerminalCheckbox,
    TerminalDropdown,
    TerminalFileUpload,
    TerminalInfoButton,
    TerminalInput,
    TerminalLabel,
    TerminalMeter,
    TerminalSecretReveal,
    TerminalSelect,
    TerminalSlider,
    TerminalTagField,
    TerminalToggle,
    ThemeProvider,
    studio,
} from '../../src';

const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
const initialTheme = params.get('theme') ?? 'graphite';

const Field: React.FC<{ label: string; htmlFor?: string; children: React.ReactNode; description?: string }> = ({ label, htmlFor, description, children }) => (
    <div>
        <TerminalLabel htmlFor={htmlFor} description={description}>
            {label}
        </TerminalLabel>
        {children}
    </div>
);

const REGIONS = [
    { id: 'eu-west', label: 'eu-west · Dublin' },
    { id: 'us-east', label: 'us-east · Virginia' },
    { id: 'ap-south', label: 'ap-south · Mumbai' },
];
const PEOPLE = [
    { id: 'ada', name: 'Ada Lovelace' },
    { id: 'alan', name: 'Alan Turing' },
    { id: 'grace', name: 'Grace Hopper' },
    { id: 'edsger', name: 'Edsger Dijkstra' },
];

const Forms: React.FC = () => {
    const [name, setName] = useState('orders-replica');
    const [search, setSearch] = useState('');
    const [tier, setTier] = useState('disk');
    const [tags, setTags] = useState<string[]>(['prod', 'eu']);
    const [agree, setAgree] = useState(true);
    const [notify, setNotify] = useState(false);
    const [toggles, setToggles] = useState({ replicate: true, compact: false, audit: true });
    const [retention, setRetention] = useState(30);
    const [secretOpen, setSecretOpen] = useState(true);

    return (
        <div className="tux-scroll" style={{ minHeight: '100vh', boxSizing: 'border-box', background: studio.ground, color: studio.text, fontFamily: studio.font, overflow: 'auto' }}>
            <PanelGrid padding={24} gap={16}>
                <ContentPanel span={4} title="Text and choice" subtitle="TerminalInput · TerminalSelect · TerminalDropdown">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <Field label="Name" htmlFor="name">
                            <TerminalInput name="name" value={name} onChange={(e) => setName(e.target.value)} />
                        </Field>
                        <Field label="Search">
                            <TerminalInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a namespace…" icon={<Search size={14} />} />
                        </Field>
                        <Field label="Storage tier">
                            <TerminalSelect
                                value={tier}
                                onChange={setTier}
                                options={[
                                    { value: 'memory', label: 'Memory' },
                                    { value: 'disk', label: 'Disk' },
                                    { value: 'archive', label: 'Archive', disabled: true, hint: 'coming soon' },
                                ]}
                            />
                        </Field>
                        <Field label="Region">
                            <TerminalDropdown values={REGIONS} defaultValue="eu-west" onSelect={() => {}} />
                        </Field>
                        <Field label="Owner">
                            <TerminalAutocomplete items={PEOPLE} displayField="name" valueField="id" placeholder="Type a name…" onSelect={() => {}} />
                        </Field>
                        <Field label="Tags">
                            <TerminalTagField selectedTags={tags} onTagsChange={setTags} availableOptions={['prod', 'staging', 'eu', 'us', 'pii']} allowCustomTags placeholder="Add a tag" />
                        </Field>
                    </div>
                </ContentPanel>
                <ContentPanel span={4} title="Switches and ranges" subtitle="TerminalToggle · TerminalCheckbox · TerminalSlider · TerminalMeter">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <TerminalToggle label="Replicate" description="Keep three copies across the group." checked={toggles.replicate} onChange={(v) => setToggles({ ...toggles, replicate: v })} />
                        <TerminalToggle label="Compact nightly" description="Rewrite segments at 02:00 UTC." checked={toggles.compact} onChange={(v) => setToggles({ ...toggles, compact: v })} />
                        <TerminalToggle label="Audit log" description="Record every write with its caller." checked={toggles.audit} onChange={(v) => setToggles({ ...toggles, audit: v })} variant="success" />
                        <TerminalCheckbox label="I understand this rewrites every segment" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                        <TerminalCheckbox label="Email me when it finishes" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
                        <Field label="Retention (days)">
                            <TerminalSlider value={retention} onChange={setRetention} min={1} max={90} unit="d" />
                        </Field>
                        <TerminalMeter label="Disk" value={0.62} caption="3.6 / 5.8 GiB" threshold={0.85} />
                        <TerminalMeter label="Quota" value={0.93} caption="93 of 100 keys" threshold={0.85} />
                        <TerminalMeter label="Network" caption="not measured" />
                    </div>
                </ContentPanel>
                <ContentPanel span={4} title="Actions and secrets" subtitle="TerminalButton · TerminalSecretReveal · TerminalFileUpload">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            <TerminalButton variant="primary">Primary</TerminalButton>
                            <TerminalButton variant="secondary">Secondary</TerminalButton>
                            <TerminalButton variant="ghost">Ghost</TerminalButton>
                            <TerminalButton variant="danger-quiet">Remove</TerminalButton>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            <TerminalButton variant="success" size="small">Success</TerminalButton>
                            <TerminalButton variant="info" size="small">Info</TerminalButton>
                            <TerminalButton variant="warning" size="small">Warning</TerminalButton>
                            <TerminalButton variant="danger" size="small">Danger</TerminalButton>
                            <TerminalButton size="small" disabled>Disabled</TerminalButton>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: studio.textMuted }}>
                            API keys are shown once
                            <TerminalInfoButton details="Copy the key now: only its hash is stored, so it cannot be shown again." />
                        </div>
                        {secretOpen ? (
                            <TerminalSecretReveal label="New API key" value="demo_key_4f9c2e7a1b8d6e3f0a5c9b2d7e1f4a8c" note="Copy it now. It will not be shown again." onDone={() => setSecretOpen(false)} />
                        ) : (
                            <TerminalButton variant="secondary" onClick={() => setSecretOpen(true)}>Issue a key</TerminalButton>
                        )}
                        <Field label="Import a CSV">
                            <TerminalFileUpload accept=".csv" onChange={() => {}} />
                        </Field>
                    </div>
                </ContentPanel>
            </PanelGrid>
        </div>
    );
};

export default (
    <ThemeProvider choice={{ defaultThemeId: initialTheme, storageKey: null }}>
        <Forms />
    </ThemeProvider>
);
