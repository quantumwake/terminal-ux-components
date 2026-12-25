import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { FileTree, pathsToTreeItems, compareFiles } from './FileTree';
import type { FileTreeItem, FileTreeProps } from './FileTree';
import { axeViolations } from './axe.test-helper';

const items = pathsToTreeItems(['checks/score.lua', 'checks/clean.lua', 'checks/deep/x.cel', 'readme.txt', 'prompts/system.txt']);

function Live(props: Partial<FileTreeProps>) {
    const [selected, setSelected] = useState<string | null>(props.selected ?? null);
    return <FileTree items={items} label="Scripts" {...props} selected={selected} onSelect={(id, item) => { setSelected(id); props.onSelect?.(id, item); }} />;
}

const tree = () => screen.getByRole('tree', { name: 'Scripts' });
const item = (name: string) => within(tree()).getByRole('treeitem', { name });
const key = (name: string, k: string) => fireEvent.keyDown(item(name), { key: k });

describe('pathsToTreeItems', () => {
    it('makes a folder for each prefix, once, with the parent named', () => {
        expect(pathsToTreeItems(['a/b/c.lua', 'a/d.lua'])).toEqual([
            { id: 'a/', parent: null, label: 'a', folder: true },
            { id: 'a/b/', parent: 'a/', label: 'b', folder: true },
            { id: 'a/b/c.lua', parent: 'a/b/', label: 'c.lua' },
            { id: 'a/d.lua', parent: 'a/', label: 'd.lua' },
        ]);
    });

    it('sorts folders first, then by label with numbers in order', () => {
        const list: FileTreeItem[] = [{ id: '1', label: 'f10' }, { id: '2', label: 'f9' }, { id: '3', label: 'z', folder: true }];
        expect([...list].sort(compareFiles).map((i) => i.label)).toEqual(['z', 'f9', 'f10']);
    });
});

describe('FileTree', () => {
    it('is a tree: levels, places among siblings, aria-expanded on folders only, one tab stop', () => {
        render(<Live />);
        const rows = within(tree()).getAllByRole('treeitem');
        expect(rows.map((r) => r.textContent)).toEqual(['checks', 'prompts', 'readme.txt']);
        expect(item('checks')).toHaveAttribute('aria-expanded', 'false');
        expect(item('readme.txt')).not.toHaveAttribute('aria-expanded');
        expect(item('readme.txt')).toHaveAttribute('aria-posinset', '3');
        expect(item('readme.txt')).toHaveAttribute('aria-setsize', '3');
        expect(rows.filter((r) => r.tabIndex === 0)).toEqual([rows[0]]);
    });

    it('keyboard: arrows, Right opens then enters, Left closes then goes up, Home and End', () => {
        render(<Live />);
        item('checks').focus();
        key('checks', 'ArrowRight');
        expect(item('checks')).toHaveAttribute('aria-expanded', 'true');
        expect(item('deep')).toHaveAttribute('aria-level', '2');
        key('checks', 'ArrowRight');
        expect(document.activeElement).toBe(item('deep'));
        key('deep', 'ArrowDown');
        expect(document.activeElement).toBe(item('clean.lua'));
        expect(item('clean.lua')).toHaveAttribute('tabindex', '0');
        key('clean.lua', 'ArrowLeft');
        expect(document.activeElement).toBe(item('checks'));
        key('checks', 'ArrowLeft');
        expect(item('checks')).toHaveAttribute('aria-expanded', 'false');
        key('checks', 'End');
        expect(document.activeElement).toBe(item('readme.txt'));
        key('readme.txt', 'Home');
        expect(document.activeElement).toBe(item('checks'));
        key('checks', 'ArrowUp');
        expect(document.activeElement).toBe(item('checks'));
    });

    it('Space selects, Enter opens a file, * opens every folder beside, a letter jumps', () => {
        const onActivate = vi.fn();
        const onSelect = vi.fn();
        render(<Live onActivate={onActivate} onSelect={onSelect} />);
        item('checks').focus();
        key('checks', '*');
        expect(item('checks')).toHaveAttribute('aria-expanded', 'true');
        expect(item('prompts')).toHaveAttribute('aria-expanded', 'true');
        key('checks', 'r');
        expect(document.activeElement).toBe(item('readme.txt'));
        key('readme.txt', ' ');
        expect(item('readme.txt')).toHaveAttribute('aria-selected', 'true');
        key('readme.txt', 'Enter');
        expect(onActivate).toHaveBeenCalledWith('readme.txt', expect.objectContaining({ label: 'readme.txt' }));
        expect(onSelect).toHaveBeenCalledTimes(2);
    });

    it('a click selects and opens a folder; a double click opens a file; the selected item shows inside closed folders', () => {
        const onActivate = vi.fn();
        render(<Live selected="checks/deep/x.cel" onActivate={onActivate} />);
        expect(item('x.cel')).toHaveAttribute('aria-selected', 'true');
        expect(item('x.cel')).toHaveAttribute('tabindex', '0');
        fireEvent.click(item('prompts'));
        expect(item('prompts')).toHaveAttribute('aria-expanded', 'true');
        fireEvent.doubleClick(item('system.txt'));
        expect(onActivate).toHaveBeenCalledWith('prompts/system.txt', expect.anything());
    });

    it('with selectionFollowsFocus, the arrows select; a disabled item is never selected', () => {
        const onSelect = vi.fn();
        const list: FileTreeItem[] = [{ id: 'a', label: 'a' }, { id: 'b', label: 'b', disabled: true }, { id: 'c', label: 'c' }];
        render(<FileTree items={list} label="Scripts" selectionFollowsFocus onSelect={onSelect} />);
        item('a').focus();
        key('a', 'ArrowDown');
        expect(onSelect).not.toHaveBeenCalled();
        expect(item('b')).toHaveAttribute('aria-disabled', 'true');
        key('b', 'ArrowDown');
        expect(onSelect).toHaveBeenCalledWith('c', list[2]);
    });

    it('controlled folders: the page owns them', () => {
        const onExpandedChange = vi.fn();
        render(<FileTree items={items} label="Scripts" expanded={['prompts/']} onExpandedChange={onExpandedChange} />);
        expect(item('prompts')).toHaveAttribute('aria-expanded', 'true');
        fireEvent.click(item('checks'));
        expect(onExpandedChange).toHaveBeenCalledWith(['prompts/', 'checks/']);
        expect(item('checks')).toHaveAttribute('aria-expanded', 'false');
    });

    it('keeps an item whose folder is missing, at the top, and an empty tree says so', () => {
        const { rerender } = render(<FileTree items={[{ id: 'x', parent: 'gone', label: 'orphan.lua' }]} label="Scripts" />);
        expect(item('orphan.lua')).toHaveAttribute('aria-level', '1');
        rerender(<FileTree items={[]} label="Scripts" emptyText="No scripts yet." />);
        expect(screen.queryByRole('tree')).toBeNull();
        expect(screen.getByText('No scripts yet.')).toBeInTheDocument();
    });

    it('has no axe violations, closed and open', async () => {
        const { container } = render(<Live defaultExpanded={['checks/', 'checks/deep/']} selected="readme.txt" />);
        expect(await axeViolations(container)).toEqual([]);
    });
});
