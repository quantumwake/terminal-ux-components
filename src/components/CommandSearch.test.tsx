import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { CommandSearch, matchesQuery } from './CommandSearch';
import type { CommandItem, CommandSource } from './CommandSearch';

const ITEMS: CommandItem[] = [
    { id: 'ns', label: 'Namespaces', keywords: ['data'] },
    { id: 'nodes', label: 'Nodes', hint: 'Cluster' },
    { id: 'keys', label: 'API keys', group: 'Admin' },
];

afterEach(() => vi.useRealTimers());

const field = () => screen.getByRole('combobox', { name: 'Search' });
const type = (text: string) => fireEvent.change(field(), { target: { value: text } });

describe('CommandSearch', () => {
    it('matches every word against label, hint and keywords', () => {
        expect(matchesQuery(ITEMS[0], 'data')).toBe(true);
        expect(matchesQuery(ITEMS[1], 'no clu')).toBe(true);
        expect(matchesQuery(ITEMS[1], 'nodes admin')).toBe(false);
        expect(matchesQuery(ITEMS[1], '  ')).toBe(false);
    });

    it('groups static matches into sections, moves with the arrows, and chooses with Enter', () => {
        const onSelect = vi.fn();
        render(<CommandSearch items={ITEMS} onSelect={onSelect} />);
        type('e');
        const list = screen.getByRole('listbox');
        expect(within(list).getByRole('group', { name: 'Go to' })).toBeInTheDocument();
        expect(within(list).getByRole('group', { name: 'Admin' })).toBeInTheDocument();
        const options = within(list).getAllByRole('option');
        expect(options.map((o) => o.textContent)).toEqual(['Namespaces', 'NodesCluster', 'API keys']);
        expect(field()).toHaveAttribute('aria-activedescendant', options[0].id);
        fireEvent.keyDown(field(), { key: 'ArrowDown' });
        expect(field()).toHaveAttribute('aria-activedescendant', options[1].id);
        expect(options[1]).toHaveAttribute('aria-selected', 'true');
        fireEvent.keyDown(field(), { key: 'ArrowUp' });
        fireEvent.keyDown(field(), { key: 'ArrowUp' });
        expect(field()).toHaveAttribute('aria-activedescendant', options[2].id);
        fireEvent.keyDown(field(), { key: 'Enter' });
        expect(onSelect).toHaveBeenCalledWith(ITEMS[2]);
        expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('asks async sources after a pause, shows them searching, then their results', async () => {
        vi.useFakeTimers();
        let release: (items: CommandItem[]) => void = () => {};
        const search = vi.fn((_q: string, _s: AbortSignal) => new Promise<CommandItem[]>((r) => (release = r)));
        const sources: CommandSource[] = [{ id: 'tenants', label: 'Tenants', search }];
        render(<CommandSearch sources={sources} debounceMs={100} />);
        type('ac');
        expect(screen.getByText('Searching…')).toBeInTheDocument();
        expect(search).not.toHaveBeenCalled();
        await act(async () => {
            vi.advanceTimersByTime(100);
        });
        expect(search).toHaveBeenCalledWith('ac', expect.any(AbortSignal));
        await act(async () => {
            release([{ id: 't1', label: 'acme' }]);
        });
        expect(within(screen.getByRole('group', { name: 'Tenants' })).getByRole('option', { name: 'acme' })).toBeInTheDocument();
    });

    it('aborts an older search when the query changes, and says when a source fails', async () => {
        vi.useFakeTimers();
        const signals: AbortSignal[] = [];
        const sources: CommandSource[] = [
            { id: 'slow', label: 'Slow', search: (_q, signal) => (signals.push(signal), new Promise(() => {})) },
            { id: 'bad', label: 'Bad', search: () => Promise.reject(new Error('down')) },
        ];
        render(<CommandSearch sources={sources} debounceMs={0} />);
        type('ab');
        await act(async () => {
            vi.advanceTimersByTime(0);
        });
        type('abc');
        expect(signals[0].aborted).toBe(true);
        await act(async () => {
            vi.advanceTimersByTime(0);
        });
        expect(screen.getByText("Couldn't search bad.")).toBeInTheDocument();
        expect(signals).toHaveLength(2);
    });

    it('says when nothing matches, and Escape closes then clears', () => {
        render(<CommandSearch items={ITEMS} />);
        type('zzz');
        expect(screen.getByText('No results')).toBeInTheDocument();
        fireEvent.keyDown(field(), { key: 'Escape' });
        expect(screen.queryByRole('listbox')).toBeNull();
        expect(field()).toHaveValue('zzz');
        fireEvent.keyDown(field(), { key: 'Escape' });
        expect(field()).toHaveValue('');
    });

    it('focuses from the shortcut key, but not while typing elsewhere', () => {
        render(
            <>
                <input aria-label="other" />
                <CommandSearch items={ITEMS} />
            </>,
        );
        fireEvent.keyDown(screen.getByLabelText('other'), { key: '/' });
        expect(field()).not.toHaveFocus();
        fireEvent.keyDown(document.body, { key: '/' });
        expect(field()).toHaveFocus();
    });
});
