// The parts a studio needs beside the shell (0.24.0): a toast queue, a form
// from a JSON Schema, the code editor, a text diff of two versions, a file
// tree, and the organization switcher with a find field.

import React, { useState } from 'react';
import {
    ContentPanel,
    FileTree,
    OrganizationSwitcher,
    PanelGrid,
    SchemaForm,
    TextDiff,
    ThemeProvider,
    ToastProvider,
    TerminalButton,
    pathsToTreeItems,
    useToast,
} from '../../src';
import type { TextDiffView } from '../../src';
import { CodeEditor } from '../../src/code-editor';

const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
const initialTheme = params.get('theme') ?? 'graphite';

const schema = {
    type: 'object',
    required: ['model'],
    properties: {
        model: { type: 'string', minLength: 1, maxLength: 200, description: 'The name of the model.' },
        temperature: { type: 'number', minimum: 0, maximum: 2 },
        max_attempts: { type: 'integer', minimum: 1, maximum: 100, default: 3 },
        mode: { type: 'string', enum: ['each_row', 'batch'], default: 'each_row' },
        enabled: { type: 'boolean', default: true },
        key: { type: 'array', maxItems: 4, items: { type: 'string', minLength: 1 } },
    },
};

const files = pathsToTreeItems(['checks/score.cel', 'checks/clean.lua', 'prompts/system.txt', 'prompts/user.txt', 'readme.txt']);

const v3 = 'local total = 0\nfor _, r in ipairs(rows) do\n  total = total + r.score\nend\nreturn total';
const v4 = 'local total = 0\nfor _, r in ipairs(rows) do\n  if r.score then\n    total = total + r.score\n  end\nend\nreturn total / #rows';

const Toasts: React.FC = () => {
    const toast = useToast();
    return (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <TerminalButton variant="secondary" onClick={() => toast.show({ tone: 'success', title: 'Saved', description: 'Version 4 of the graph.' })}>Saved</TerminalButton>
            <TerminalButton variant="secondary" onClick={() => toast.show({ tone: 'warning', title: 'Quota at 90%', action: { label: 'Open usage', onClick: () => {} } })}>Warning</TerminalButton>
            <TerminalButton variant="secondary" onClick={() => toast.show({ tone: 'danger', title: 'The run failed', description: 'request 01J… · check_failed' })}>Error</TerminalButton>
        </div>
    );
};

const Parts: React.FC = () => {
    const [value, setValue] = useState<unknown>({ model: '' });
    const [code, setCode] = useState("row.score >= 0.5 && has(row.label) // keep good rows\n|| row.label in ['gold', 'silver']");
    const [view, setView] = useState<TextDiffView>('unified');
    const [file, setFile] = useState<string | null>('checks/score.cel');
    const [org, setOrg] = useState('o1');
    return (
        <PanelGrid>
            <ContentPanel span={4} title="Organization switcher">
                <OrganizationSwitcher current={org} onChoose={setOrg} filterAt={3} organizations={[{ id: 'o1', label: 'Research', hint: 'Admin' }, { id: 'o2', label: 'Platform', hint: 'Member' }, { id: 'o3', label: 'Data', hint: 'Member' }]} />
            </ContentPanel>
            <ContentPanel span={8} title="Toasts">
                <Toasts />
            </ContentPanel>
            <ContentPanel span={4} title="Scripts">
                <FileTree items={files} label="Scripts" selected={file} onSelect={setFile} defaultExpanded={['checks/']} />
            </ContentPanel>
            <ContentPanel span={8} title="Condition (CEL)">
                <CodeEditor language="cel" label="Condition" value={code} onChange={setCode} problems={[{ message: 'The column "label" is not in the state.', line: 1, column: 25 }]} />
            </ContentPanel>
            <ContentPanel span={5} title="Settings (from a JSON Schema)">
                <SchemaForm schema={schema} value={value} onChange={setValue} onSubmit={() => {}} submitLabel="Save" label="Settings" />
            </ContentPanel>
            <ContentPanel span={7} title="Version 3 → version 4">
                <TextDiff before={v3} after={v4} view={view} onViewChange={setView} beforeLabel="Version 3" afterLabel="Version 4" />
            </ContentPanel>
        </PanelGrid>
    );
};

export default (
    <ThemeProvider choice={{ defaultThemeId: initialTheme, storageKey: null }}>
        <ToastProvider>
            <Parts />
        </ToastProvider>
    </ThemeProvider>
);
