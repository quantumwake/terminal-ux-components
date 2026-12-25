import React, { useEffect, useMemo, useRef, useState } from 'react';
import { studio, radius } from '../theme/studio';
import { ShellIcon } from './shellIcons';
import { ShellStyles } from './shellStyles';
import { ancestorKeys, flattenTree, groupTree } from './groupTree';
import type { TreeNode } from './groupTree';

// FileTree is a tree of files and folders (a project's scripts), as the
// WAI-ARIA tree pattern: role=tree, each row a treeitem with its level, its
// place among its siblings, and aria-expanded on a folder.
//
// It is built on groupTree and flattenTree: items name their parent, and an
// item whose parent is not in the list is a top-level item.
//
// Keyboard: Up and Down move; Right opens a folder, then goes to its first
// item; Left closes a folder, else goes to its folder; Home and End; Enter
// opens a file (onActivate) or a folder; Space selects; * opens every folder
// beside the focused one; typing a letter goes to the next item that starts
// with it. One row is a tab stop (roving tabindex).

export interface FileTreeItem {
    id: string;
    /** The folder's id; empty for a top-level item. */
    parent?: string | null;
    label: string;
    /** A folder, also when it has no items. */
    folder?: boolean;
    /** Replaces the file or folder icon. */
    icon?: React.ReactNode;
    /** At the right end: a size, a state word. Not a control. */
    meta?: React.ReactNode;
    disabled?: boolean;
}

export interface FileTreeProps {
    items: readonly FileTreeItem[];
    /** The tree's accessible name ("Scripts"). */
    label: string;
    selected?: string | null;
    onSelect?: (id: string, item: FileTreeItem) => void;
    /** Enter or a double click on a file. */
    onActivate?: (id: string, item: FileTreeItem) => void;
    /** The open folders (controlled). */
    expanded?: readonly string[];
    defaultExpanded?: readonly string[];
    onExpandedChange?: (expanded: string[]) => void;
    /** Move the selection with the focus (single select). Default false: Space, Enter or a click selects. */
    selectionFollowsFocus?: boolean;
    /** The order in each folder. Default: folders first, then by label (numbers in order). */
    compare?: (a: FileTreeItem, b: FileTreeItem) => number;
    /** What an empty tree says. */
    emptyText?: React.ReactNode;
    /** Rows of 24px instead of 28px. */
    dense?: boolean;
}

const collator = typeof Intl !== 'undefined' ? new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }) : null;

export function compareFiles(a: FileTreeItem, b: FileTreeItem): number {
    if (Boolean(a.folder) !== Boolean(b.folder)) return a.folder ? -1 : 1;
    return collator ? collator.compare(a.label, b.label) : a.label < b.label ? -1 : a.label > b.label ? 1 : 0;
}

/**
 * pathsToTreeItems makes tree items from paths ('scripts/clean.lua'). Each
 * folder is an item whose id ends with the separator ('scripts/'); each file
 * keeps its path as its id.
 */
export function pathsToTreeItems(paths: readonly string[], separator = '/'): FileTreeItem[] {
    const out = new Map<string, FileTreeItem>();
    for (const path of paths) {
        const parts = path.split(separator).filter(Boolean);
        let parent: string | null = null;
        for (let i = 0; i < parts.length - 1; i++) {
            const id = parts.slice(0, i + 1).join(separator) + separator;
            if (!out.has(id)) out.set(id, { id, parent, label: parts[i], folder: true });
            parent = id;
        }
        if (parts.length) out.set(path, { id: path, parent, label: parts[parts.length - 1] });
    }
    return [...out.values()];
}

export const FileTree: React.FC<FileTreeProps> = ({ items, label, selected = null, onSelect, onActivate, expanded, defaultExpanded, onExpandedChange, selectionFollowsFocus = false, compare = compareFiles, emptyText = 'Nothing here yet.', dense = false }) => {
    const keyOf = (i: FileTreeItem) => i.id;
    const parentOf = (i: FileTreeItem) => i.parent ?? null;
    const [own, setOwn] = useState<string[]>(() => [...(defaultExpanded ?? []), ...(selected ? ancestorKeys(items, { key: keyOf, parent: parentOf }, selected) : [])]);
    const open = useMemo(() => new Set(expanded ?? own), [expanded, own]);
    const setOpen = (next: Set<string>) => {
        const list = [...next];
        if (expanded === undefined) setOwn(list);
        onExpandedChange?.(list);
    };

    const roots = useMemo(() => groupTree(items, { key: keyOf, parent: parentOf, compare }), [items, compare]);
    // Each node's place among its siblings, and its parent, for aria and Left.
    const place = useMemo(() => {
        const m = new Map<string, { pos: number; size: number; parent: string | null; node: TreeNode<FileTreeItem> }>();
        const walk = (nodes: TreeNode<FileTreeItem>[], parent: string | null) => {
            const stack: Array<[TreeNode<FileTreeItem>[], string | null]> = [[nodes, parent]];
            while (stack.length) {
                const [list, up] = stack.pop()!;
                list.forEach((n, i) => {
                    m.set(n.key, { pos: i + 1, size: list.length, parent: up, node: n });
                    if (n.children.length) stack.push([n.children, n.key]);
                });
            }
        };
        walk(roots, null);
        return m;
    }, [roots]);
    const rows = useMemo(() => flattenTree(roots, (k) => open.has(k)), [roots, open]);
    const isFolder = (row: { item: FileTreeItem; count: number }) => Boolean(row.item.folder) || row.count > 0;

    const [focusKey, setFocusKey] = useState<string | null>(null);
    const refs = useRef(new Map<string, HTMLLIElement>());
    const typed = useRef({ text: '', at: 0 });
    const tabKey = rows.some((r) => r.key === focusKey) ? focusKey : rows.some((r) => r.key === selected) ? selected : rows[0]?.key ?? null;

    // A selected item hidden in a closed folder: open the folders above it.
    useEffect(() => {
        if (!selected) return;
        const up = ancestorKeys(items, { key: keyOf, parent: parentOf }, selected);
        if (up.some((k) => !open.has(k))) setOpen(new Set([...open, ...up]));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selected]);

    const focus = (key: string) => {
        setFocusKey(key);
        refs.current.get(key)?.focus();
        if (selectionFollowsFocus) {
            const row = rows.find((r) => r.key === key);
            if (row && !row.item.disabled && key !== selected) onSelect?.(key, row.item);
        }
    };
    const choose = (key: string) => {
        const row = rows.find((r) => r.key === key);
        if (row && !row.item.disabled) onSelect?.(key, row.item);
    };
    const toggle = (key: string, to?: boolean) => {
        const next = new Set(open);
        const want = to ?? !open.has(key);
        if (want) next.add(key);
        else next.delete(key);
        setOpen(next);
    };

    const onKeyDown = (event: React.KeyboardEvent, index: number) => {
        const row = rows[index];
        const folder = isFolder(row);
        switch (event.key) {
            case 'ArrowDown':
                if (rows[index + 1]) focus(rows[index + 1].key);
                break;
            case 'ArrowUp':
                if (rows[index - 1]) focus(rows[index - 1].key);
                break;
            case 'Home':
                if (rows[0]) focus(rows[0].key);
                break;
            case 'End':
                if (rows.length) focus(rows[rows.length - 1].key);
                break;
            case 'ArrowRight':
                if (folder && !row.open) toggle(row.key, true);
                else if (folder && row.open && rows[index + 1]?.depth === row.depth + 1) focus(rows[index + 1].key);
                break;
            case 'ArrowLeft': {
                if (folder && row.open) toggle(row.key, false);
                else {
                    const up = place.get(row.key)?.parent;
                    if (up) focus(up);
                }
                break;
            }
            case 'Enter':
                if (folder) toggle(row.key);
                else if (!row.item.disabled) {
                    choose(row.key);
                    onActivate?.(row.key, row.item);
                }
                break;
            case ' ':
                choose(row.key);
                break;
            case '*': {
                const parent = place.get(row.key)?.parent ?? null;
                const next = new Set(open);
                for (const r of rows) if (place.get(r.key)?.parent === parent && isFolder(r)) next.add(r.key);
                setOpen(next);
                break;
            }
            default: {
                if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
                const now = Date.now();
                typed.current = { text: (now - typed.current.at < 600 ? typed.current.text : '') + event.key.toLowerCase(), at: now };
                const text = typed.current.text;
                const order = [...rows.slice(index + (text.length === 1 ? 1 : 0)), ...rows.slice(0, index + (text.length === 1 ? 1 : 0))];
                const hit = order.find((r) => r.item.label.toLowerCase().startsWith(text));
                if (hit) focus(hit.key);
                break;
            }
        }
        event.preventDefault();
        event.stopPropagation();
    };

    if (rows.length === 0) {
        return (
            // No role=tree: a tree must hold treeitems.
            <div aria-label={label} role="group" style={{ padding: '8px 10px', color: studio.textFaint, fontFamily: studio.font, fontSize: 13 }}>
                {emptyText}
            </div>
        );
    }

    const height = dense ? 24 : 28;
    return (
        <>
        <ShellStyles />
        <ul role="tree" aria-label={label} style={{ margin: 0, padding: 2, listStyle: 'none', fontFamily: studio.font, fontSize: 13 }}>
            {rows.map((row, index) => {
                const folder = isFolder(row);
                const p = place.get(row.key)!;
                const on = row.key === selected;
                return (
                    <li
                        key={row.key}
                        ref={(el) => {
                            if (el) refs.current.set(row.key, el);
                            else refs.current.delete(row.key);
                        }}
                        role="treeitem"
                        aria-level={row.depth + 1}
                        aria-setsize={p.size}
                        aria-posinset={p.pos}
                        aria-expanded={folder ? row.open : undefined}
                        aria-selected={on}
                        aria-disabled={row.item.disabled || undefined}
                        tabIndex={row.key === tabKey ? 0 : -1}
                        className="tux-tree-row tux-focus"
                        onKeyDown={(e) => onKeyDown(e, index)}
                        onFocus={() => setFocusKey(row.key)}
                        onClick={() => {
                            focus(row.key);
                            if (folder) toggle(row.key);
                            choose(row.key);
                        }}
                        onDoubleClick={() => {
                            if (!folder && !row.item.disabled) onActivate?.(row.key, row.item);
                        }}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            height,
                            padding: `0 8px 0 ${6 + row.depth * 16}px`,
                            borderRadius: radius(6),
                            background: on ? studio.selected : 'transparent',
                            boxShadow: on ? `inset 2px 0 0 ${studio.accent}` : undefined,
                            color: on ? studio.text : studio.textMuted,
                            cursor: row.item.disabled ? 'default' : 'pointer',
                            opacity: row.item.disabled ? 0.5 : 1,
                            userSelect: 'none',
                            outlineOffset: -2,
                        }}
                    >
                        <span aria-hidden="true" className="tux-chevron" style={{ display: 'inline-flex', width: 12, flex: 'none', color: studio.textFaint, transform: row.open ? 'rotate(90deg)' : undefined }}>
                            {folder ? <ShellIcon name="chevronRight" size={12} /> : null}
                        </span>
                        <span aria-hidden="true" style={{ display: 'inline-flex', flex: 'none', color: on ? studio.accent : studio.textFaint }}>
                            {row.item.icon ?? <ShellIcon name={folder ? 'folder' : 'file'} size={14} />}
                        </span>
                        <span style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: folder ? studio.font : studio.mono, fontSize: folder ? 13 : 12.5 }}>{row.item.label}</span>
                        {row.item.meta !== undefined ? <span style={{ flex: 'none', fontSize: 12, color: studio.textFaint }}>{row.item.meta}</span> : null}
                    </li>
                );
            })}
        </ul>
        </>
    );
};

export default FileTree;
