// TerminalTable.tsx — the compact INLINE data table: a dense, theme-styled
// table for dashboards, drawers, and status panels (members, nodes, query
// results). Unlike TerminalDataTable2 (the modal result browser with search/
// pagination/JSON trees), this renders in place with zero chrome.
//
// Every cell carries its own padding and stays on one line — the two defects
// dense hand-rolled tables reliably develop (naked <th>s colliding, ids
// wrapping mid-name). Wide tables scroll inside the component's own frame,
// never the page. Cells only ELIDE (…) when the host asks for it (`truncate`),
// so the plain table keeps the scrolling behaviour it always had.
//
// Selection and paging are both OPTIONAL and CONTROLLED — the table never
// owns either. Pass `selectedKeys`/`onSelectionChange` to get a checkbox
// column (header tri-state over the current page, shift-click range within
// the page); pass `page`/`pageSize`/`onPageChange` to get a First/Prev/Next/
// Last footer. Both survive re-renders driven entirely by the host, which is
// what lets selection survive paging: the host just keeps the same Set while
// swapping `rows` for a new page.
//
// Rows can open in place (`renderDetails`, `expandedKeys`): the table is a
// disclosure list. See the comment on those props; the caller owns which
// rows are open, and toggles them in `onRowClick`.
//
// Rows can also be a tree (`rowDepth`, `rowGroup`, `onGroupToggle`): the
// host passes the rows already in tree order (groupTree and flattenTree
// build it), and the table indents a child row and puts a count button in
// a parent row's first cell. Keys, selection and paging see one flat list.
//
// Pass NONE of the new props and the DOM is byte-for-byte the table of
// v0.3.12 — same single scrolling <div>, same class strings, no checkbox
// column, no footer, no tab stop. See TerminalTable.test.tsx ("back-compat").
import React, { ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTheme } from '../theme';
import { TerminalCheckbox } from './TerminalCheckbox';
import { TerminalButton } from './TerminalButton';
import { TerminalSelect } from './TerminalSelect';
import { studio, radius } from '../theme/studio';
import { ShellStyles } from './shellStyles';
import { Chevron } from './ListRow';
import { GroupToggle } from './ListGroup';
import { SortControl } from './SortControl';

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

export interface TerminalTableColumn<T> {
    key: string;
    /** Header text; defaults to `key`, '' for an action column. */
    label?: string;
    width?: number | string;
    align?: 'left' | 'right' | 'center';
    /** Cell renderer; defaults to String(row[key] ?? '—'). */
    render?: (row: T, index: number) => ReactNode;
    /** Extra classes on every body cell (e.g. a color token). */
    className?: string;
    headerClassName?: string;
    /** Renders a clickable, aria-sort header; only meaningful with `sort`/`onSortChange`. */
    sortable?: boolean;
    /** Elide this cell with `…` (+ a `title`) instead of widening the table. Overrides the table-level `truncate`. */
    truncate?: boolean;
    /**
     * Machine text (an id, a size, a count): set in IBM Plex Mono with
     * tabular figures so a column lines up. Studio look only; the terminal
     * look is mono throughout.
     */
    mono?: boolean;
}

/**
 * How the table is drawn.
 *
 * - `terminal` (default): the dense mono table every existing host has.
 * - `studio`: the statefs.ai App v2 table (style guide, "Tables and
 *   lists"): IBM Plex Sans, a header band on `card`, comfortable rows with
 *   a `rule` between them, a hover and an active row on the background
 *   ladder, in a framed `panel`. Drawn from the studio tokens, so it
 *   follows the theme without the host's Tailwind.
 */
export type TerminalTableLook = 'terminal' | 'studio';

export type TerminalTableSortDirection = 'asc' | 'desc';

export interface TerminalTableSort {
    key: string;
    direction: TerminalTableSortDirection;
}

export interface TerminalTableProps<T> {
    columns: TerminalTableColumn<T>[];
    rows: T[];
    /**
     * Stable row identity; defaults to the row index. Keys are compared as
     * strings, so selection needs one that is globally stable (not just stable
     * within a page) for it to survive paging.
     */
    rowKey?: (row: T, index: number) => React.Key;
    /** Rendered as a full-width row when `rows` is empty (and not loading/error). */
    empty?: ReactNode;
    /** Keep the header visible while the body scrolls. */
    stickyHeader?: boolean;
    /** Scroll the table past this height (px or any CSS length). */
    maxHeight?: number | string;
    onRowClick?: (row: T, index: number) => void;
    /**
     * Makes the rows open in place (a disclosure list). A row whose key is
     * in `expandedKeys` shows what this returns in a full-width row under
     * it, as one block with the row. The first cell gains a chevron button
     * (aria-expanded, and aria-controls naming the details row while it
     * shows); its name is the row's label. A click on the button or on the
     * row calls `onRowClick`, so the host toggles its own state (several
     * rows can be open). The row itself is not a tab stop. A click on a
     * `rowActions` cell or inside the details never toggles. Return nothing
     * (null, false, '') and the row shows no details. Without it the table
     * is unchanged.
     */
    renderDetails?: (row: T, index: number) => ReactNode;
    /**
     * The open rows, compared as strings with `rowKey`. Without a `rowKey`
     * the key is the row's index in `rows`, so an open row follows its
     * place, not its data: pass a `rowKey` for any list that sorts, filters
     * or pages. Only used with `renderDetails`.
     */
    expandedKeys?: ReadonlySet<React.Key> | React.Key[];
    /**
     * A tree's depth per row: 0 (or nothing) for a top-level row, 1 for a row
     * under it, and so on. The first cell is indented, with a `line` rule at
     * its left; stacked (a phone), the whole row is indented. The host passes
     * the rows in tree order (flattenTree).
     */
    rowDepth?: (row: T, index: number) => number;
    /**
     * A parent row's group: how many rows sit under it and whether they
     * show. Its first cell gains a count button after the content
     * (aria-expanded). A click on it calls `onGroupToggle`, never
     * `onRowClick`, so a row's details and its group are separate. Return
     * nothing, or a count of 0, for a row without a group.
     */
    rowGroup?: (row: T, index: number) => { count: number; open: boolean; noun?: string; label?: string } | null | undefined;
    /** Shows or hides a row's group. The host owns which groups are open. */
    onGroupToggle?: (row: T, index: number) => void;
    /** The `<tr>`'s id, the target of a deep link (`#<id>`): the page reads the link and opens the row. */
    rowId?: (row: T, index: number) => string | undefined;
    /** Extra classes per row, e.g. to dim an already-chosen row. */
    rowClassName?: (row: T, index: number) => string;
    /** A trailing, unlabeled cell per row (icon buttons, a menu trigger). */
    rowActions?: (row: T, index: number) => ReactNode;
    /**
     * A row's plain-text name, used for the selection checkbox's accessible
     * label. Defaults to the first column's text (when it renders a string)
     * or the row key.
     */
    rowLabel?: (row: T, index: number) => string;
    className?: string;
    /** Replaces the `<thead>` background (default: the theme's surface) — e.g. the elevated band a pane header wants. */
    headerClassName?: string;
    /** Extra classes on the paging footer, e.g. to sit it on an elevated band. */
    footerClassName?: string;
    /** Tight row padding. Default: true for the terminal look, false for the studio look. */
    dense?: boolean;
    /** The table's look; default 'terminal' (unchanged). See TerminalTableLook. */
    look?: TerminalTableLook;
    /** Studio look: draw the table in its own framed panel (border and corners). Default true. */
    framed?: boolean;
    /**
     * The row that is open elsewhere (in an inspector, a window): drawn on
     * `selected` with an accent bar, and marked aria-current. Compared as a
     * string with `rowKey`. Studio look only.
     */
    activeKey?: React.Key | null;
    /**
     * Studio look: below 600px of the table's own width, each row becomes a
     * stacked item — the first column as its heading, every other column a
     * "label  value" line (App v2's people table on a phone). Default true.
     */
    stack?: boolean;
    /**
     * Elide every cell with `…` (+ a `title` with the full text) rather than
     * letting a wide table scroll sideways. Default false — the historical
     * behaviour. A column's own `truncate` overrides this.
     */
    truncate?: boolean;

    /** Keeps the previous `rows` on screen, dimmed, instead of collapsing the table while a page loads. */
    loading?: boolean;
    /** Replaces the body with an error message and a retry button. */
    error?: string | null;
    onRetry?: () => void;

    // ---- Paging: controlled, server-driven. Omit `page` for no footer. ----
    /** 0-based current page. */
    page?: number;
    pageSize?: number;
    /** Total row count; omit when unknown (footer shows "N–M" and enables Next while `hasMore`, hides Last). */
    total?: number;
    /** Whether a further page exists, when `total` is unknown. */
    hasMore?: boolean;
    onPageChange?: (page: number) => void;
    pageSizeOptions?: number[];
    onPageSizeChange?: (pageSize: number) => void;

    // ---- Selection: controlled, survives paging. Omit `selectedKeys` for no selection column. ----
    selectedKeys?: Set<string> | string[];
    onSelectionChange?: (next: Set<string>) => void;
    /** A row that cannot be selected (already chosen, locked, …). */
    isRowSelectable?: (row: T) => boolean;
    /** Tooltip explaining why a row's checkbox is disabled. */
    selectionDisabledReason?: (row: T) => string | undefined;

    // ---- Sorting: optional, controlled. Omit either half to skip it entirely. ----
    sort?: TerminalTableSort;
    onSortChange?: (sort: TerminalTableSort) => void;
}

function toSet(keys: Set<string> | string[] | undefined): Set<string> {
    if (keys instanceof Set) return keys;
    return new Set(keys ?? []);
}

// A value React would draw: not empty, and not a boolean left by `cond && <X/>`.
const shows = (v: ReactNode) => v !== undefined && v !== null && v !== '' && v !== false && v !== true;

function defaultRowKey<T>(_row: T, index: number): React.Key {
    return index;
}

function pageBounds(page: number, pageSize: number, rowCount: number) {
    if (rowCount === 0) return { start: 0, end: 0 };
    const start = page * pageSize + 1;
    return { start, end: page * pageSize + rowCount };
}

interface PagingFooterProps {
    page: number;
    pageSize: number;
    total?: number;
    hasMore?: boolean;
    rowCount: number;
    onPageChange: (page: number) => void;
    pageSizeOptions?: number[];
    onPageSizeChange?: (pageSize: number) => void;
    className?: string;
    studioLook?: boolean;
}

function PagingFooter({ page, pageSize, total, hasMore, rowCount, onPageChange, pageSizeOptions, onPageSizeChange, className, studioLook = false }: PagingFooterProps) {
    const theme = useTheme();
    const { start, end } = pageBounds(page, pageSize, rowCount);
    const totalKnown = total !== undefined;
    const lastPage = totalKnown ? Math.max(0, Math.ceil(total / pageSize) - 1) : undefined;
    const atFirst = page <= 0;
    const atLast = totalKnown ? page >= (lastPage as number) : !hasMore;
    const rangeText = totalKnown ? `${start}–${end} of ${total.toLocaleString()}` : `${start}–${end}`;

    // A page-size change keeps the first visible row in view: the new page is
    // whichever one now contains it. Without this, "50 → 250" on page 40 jumps
    // to row 10,000 of a list that now only has 40 pages' worth of rows.
    const changePageSize = (next: number) => {
        const firstIndex = page * pageSize;
        onPageSizeChange?.(next);
        const nextPage = Math.floor(firstIndex / next);
        if (nextPage !== page) onPageChange(nextPage);
    };

    return (
        <div
            className={studioLook ? cx('flex flex-none flex-wrap items-center justify-between gap-2', className) : cx('flex flex-none flex-wrap items-center justify-between gap-2 border-t px-2 py-1.5', theme.border, theme.default.text.muted, className)}
            style={studioLook ? { borderTop: `1px solid ${studio.line}`, padding: '8px 12px', color: studio.textFaint, fontFamily: studio.font, fontSize: 12 } : undefined}
        >
            <span className="text-[11px] tabular-nums">{rangeText}</span>
            <div className="flex items-center gap-3">
                {pageSizeOptions && pageSizeOptions.length > 0 && onPageSizeChange && (
                    <div className="flex items-center gap-1.5">
                        <span className="text-[11px]">rows</span>
                        <TerminalSelect
                            size="small"
                            value={String(pageSize)}
                            options={pageSizeOptions.map((n) => ({ value: String(n), label: String(n) }))}
                            onChange={(v) => changePageSize(Number(v))}
                            className="w-16"
                        />
                    </div>
                )}
                <div className="flex items-center gap-1">
                    <TerminalButton size="small" variant="ghost" disabled={atFirst} onClick={() => onPageChange(0)} title="First page" aria-label="First page">First</TerminalButton>
                    <TerminalButton size="small" variant="ghost" disabled={atFirst} onClick={() => onPageChange(page - 1)} title="Previous page" aria-label="Previous page">Prev</TerminalButton>
                    <TerminalButton size="small" variant="ghost" disabled={atLast} onClick={() => onPageChange(page + 1)} title="Next page" aria-label="Next page">Next</TerminalButton>
                    {totalKnown && (
                        <TerminalButton size="small" variant="ghost" disabled={atLast} onClick={() => onPageChange(lastPage as number)} title="Last page" aria-label="Last page">Last</TerminalButton>
                    )}
                </div>
            </div>
        </div>
    );
}

// studioStyles are the studio look's boxes (style guide, "Tables and
// lists"): the frame is a `panel` with a `line` hairline, the header a
// `card` band in 12px `textFaint`, each row a `rule` apart. Comfortable rows
// are 12px x 16px; dense ones 8px x 12px.
function studioStyles(tight: boolean) {
    const pad = tight ? '8px 12px' : '12px 16px';
    const headPad = tight ? '8px 12px' : '10px 16px';
    return {
        frame: { display: 'flex', flexDirection: 'column', minHeight: 0, background: studio.panel, border: `1px solid ${studio.line}`, borderRadius: radius(12), overflow: 'hidden' } as React.CSSProperties,
        table: { width: '100%', borderCollapse: 'collapse', fontFamily: studio.font, fontSize: tight ? 13 : 14, lineHeight: 1.4, color: studio.text } as React.CSSProperties,
        thead: { background: studio.card } as React.CSSProperties,
        sticky: { position: 'sticky', top: 0, zIndex: 1 } as React.CSSProperties,
        th: { padding: headPad, fontSize: 12, fontWeight: 500, color: studio.textFaint, whiteSpace: 'nowrap', textAlign: 'left', borderBottom: `1px solid ${studio.line}`, background: studio.card } as React.CSSProperties,
        sortButton: { display: 'inline-flex', alignItems: 'center', gap: 4, padding: 0, border: 0, background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer' } as React.CSSProperties,
        td: { padding: pad, verticalAlign: 'middle' } as React.CSSProperties,
        notice: { padding: '28px 16px', textAlign: 'center', fontSize: 13, color: studio.textFaint } as React.CSSProperties,
        error: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, color: studio.danger } as React.CSSProperties,
    };
}

type StudioBoxes = ReturnType<typeof studioStyles>;

// studioOpenBackground is the step of an open row and its details row: the
// quieter `ground`, or `rowSelected` when the row is checked.
const studioOpenBackground = (selected: boolean) => (selected ? studio.rowSelected : studio.ground);

// studioRow is one body row: a `rule` under it (none under the last, the
// frame closes it), and the background ladder for state: `selected` with
// an accent bar for the active row, `rowSelected` for a checked one. Hover
// is SHELL_CSS's .tux-row-click.
function studioRow(state: { last: boolean; selected: boolean; active: boolean; focused: boolean; open: boolean }): React.CSSProperties {
    // An open row joins its details row: no rule between them, and one step
    // down the ladder (`ground` under the frame's `panel`). A checked row
    // keeps its own step (see studioOpenBackground), and the active row
    // keeps its accent bar.
    const out: React.CSSProperties = { borderBottom: state.last || state.open ? undefined : `1px solid ${studio.rule}` };
    if (state.open) {
        const shadows = [state.active ? `inset 3px 0 0 ${studio.accent}` : null, state.focused ? `inset 0 0 0 1px ${studio.accent}` : null].filter(Boolean);
        return { ...out, background: studioOpenBackground(state.selected), boxShadow: shadows.length > 0 ? shadows.join(', ') : undefined };
    }
    if (state.active) return { ...out, background: studio.selected, boxShadow: `inset 3px 0 0 ${studio.accent}` };
    if (state.selected) return { ...out, background: studio.rowSelected };
    if (state.focused) return { ...out, boxShadow: `inset 0 0 0 1px ${studio.accent}` };
    return out;
}

// studioCell is one body cell: the column's alignment, mono for machine
// text, and either one line with an ellipsis or one line that scrolls.
function studioCell<T>(s: StudioBoxes, c: TerminalTableColumn<T>, elide: boolean): React.CSSProperties {
    const out: React.CSSProperties = { ...s.td, textAlign: c.align ?? 'left', whiteSpace: 'nowrap' };
    if (c.width != null) out.width = c.width;
    if (elide) Object.assign(out, { maxWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' });
    if (c.mono) Object.assign(out, { fontFamily: studio.mono, fontSize: 13, fontVariantNumeric: 'tabular-nums', color: studio.textMuted });
    return out;
}

export function TerminalTable<T>({
    columns,
    rows,
    rowKey = defaultRowKey,
    empty = 'no rows',
    stickyHeader = false,
    maxHeight,
    onRowClick,
    rowClassName,
    rowActions,
    renderDetails,
    expandedKeys,
    rowDepth,
    rowGroup,
    onGroupToggle,
    rowId,
    rowLabel,
    className = '',
    headerClassName,
    footerClassName,
    dense,
    truncate = false,
    look = 'terminal',
    framed = true,
    activeKey,
    stack = true,

    loading = false,
    error = null,
    onRetry,

    page,
    pageSize,
    total,
    hasMore,
    onPageChange,
    pageSizeOptions,
    onPageSizeChange,

    selectedKeys,
    onSelectionChange,
    isRowSelectable,
    selectionDisabledReason,

    sort,
    onSortChange,
}: TerminalTableProps<T>) {
    const theme = useTheme();
    const idBase = useId();
    const studioLook = look === 'studio';
    const tight = dense ?? !studioLook;
    const active = activeKey === undefined || activeKey === null ? null : String(activeKey);
    // The shift-range anchor is remembered by KEY as well as index: an index
    // alone survives a page change and would then anchor a range on a row the
    // user never clicked.
    const [anchor, setAnchor] = useState<{ index: number; key: string } | null>(null);
    const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
    const rowRefs = useRef(new Map<number, HTMLTableRowElement>());

    const hasSelection = selectedKeys !== undefined && !!onSelectionChange;
    const hasPaging = page !== undefined && pageSize !== undefined && !!onPageChange;
    const selectedSet = useMemo(() => toSet(selectedKeys), [selectedKeys]);
    const expandable = renderDetails !== undefined;
    const expandedSet = useMemo(() => new Set(Array.from(expandedKeys ?? [], String)), [expandedKeys]);

    const keyOf = useCallback((row: T, index: number) => String(rowKey(row, index)), [rowKey]);
    const isSelectable = useCallback((row: T) => (isRowSelectable ? isRowSelectable(row) : true), [isRowSelectable]);

    const selectablePageKeys = useMemo(
        () => rows.map((r, i) => (isSelectable(r) ? keyOf(r, i) : null)).filter((k): k is string => k !== null),
        [rows, isSelectable, keyOf],
    );
    const selectedOnPage = selectablePageKeys.filter((k) => selectedSet.has(k));
    const allOnPageSelected = selectablePageKeys.length > 0 && selectedOnPage.length === selectablePageKeys.length;
    const someOnPageSelected = selectedOnPage.length > 0 && !allOnPageSelected;

    const commitSelection = (next: Set<string>) => onSelectionChange?.(next);

    const toggleAllOnPage = () => {
        const next = new Set(selectedSet);
        if (allOnPageSelected) selectablePageKeys.forEach((k) => next.delete(k));
        else selectablePageKeys.forEach((k) => next.add(k));
        commitSelection(next);
    };

    // The anchor only counts while the row it was set on is still the row at
    // that index — i.e. within the page it was clicked on.
    const anchorIndex = anchor !== null && anchor.index < rows.length && keyOf(rows[anchor.index], anchor.index) === anchor.key
        ? anchor.index
        : null;

    const toggleRow = (index: number, shiftKey: boolean) => {
        const row = rows[index];
        if (!isSelectable(row)) return;
        const key = keyOf(row, index);
        const next = new Set(selectedSet);
        const targetSelected = !selectedSet.has(key);

        if (shiftKey && anchorIndex !== null) {
            const from = Math.min(anchorIndex, index);
            const to = Math.max(anchorIndex, index);
            for (let i = from; i <= to; i += 1) {
                const r = rows[i];
                if (!isSelectable(r)) continue; // an unselectable row inside the range is skipped, not forced
                const k = keyOf(r, i);
                if (targetSelected) next.add(k);
                else next.delete(k);
            }
        } else if (targetSelected) {
            next.add(key);
        } else {
            next.delete(key);
        }

        setAnchor({ index, key });
        commitSelection(next);
    };

    const toggleSort = (col: TerminalTableColumn<T>) => {
        if (!col.sortable || !onSortChange) return;
        const direction: TerminalTableSortDirection = sort?.key === col.key && sort.direction === 'asc' ? 'desc' : 'asc';
        onSortChange({ key: col.key, direction });
    };

    const lastPage = hasPaging && total !== undefined
        ? Math.max(0, Math.ceil(total / (pageSize as number)) - 1)
        : undefined;

    // `total` can shrink under the current page (a filter narrowed the set, or
    // rows were deleted). Ask the host — ONCE per value — to move to the last
    // valid page; a host that ignores it must not be looped over.
    const correctedTo = useRef<number | null>(null);
    const onPageChangeRef = useRef(onPageChange);
    onPageChangeRef.current = onPageChange;
    useEffect(() => {
        if (!hasPaging || lastPage === undefined) return;
        if ((page as number) <= lastPage) {
            correctedTo.current = null;
            return;
        }
        if (correctedTo.current === lastPage) return;
        correctedTo.current = lastPage;
        onPageChangeRef.current?.(lastPage);
    }, [hasPaging, page, lastPage]);

    // Focus never falls off the end when the page shrinks — it lands on the
    // new last row, so removing a row keeps the keyboard where the user was.
    useEffect(() => {
        setFocusedIndex((i) => (i === null ? null : rows.length === 0 ? null : Math.min(i, rows.length - 1)));
    }, [rows]);

    useEffect(() => {
        if (focusedIndex === null) return;
        rowRefs.current.get(focusedIndex)?.scrollIntoView?.({ block: 'nearest' });
    }, [focusedIndex]);

    const canPageForward = total !== undefined
        ? (page as number) < Math.ceil(total / (pageSize as number)) - 1
        : !!hasMore;

    const focusable = hasSelection || hasPaging;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        // Only keys from the box itself or from a body row. A key pressed in a
        // control (an input, a checkbox, a button) or in the details row
        // belongs to that control.
        if (e.target !== e.currentTarget && !Array.from(rowRefs.current.values()).includes(e.target as HTMLTableRowElement)) return;
        if (!focusable || rows.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setFocusedIndex((i) => Math.min(rows.length - 1, i === null ? 0 : i + 1));
            return;
        }
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            setFocusedIndex((i) => Math.max(0, i === null ? 0 : i - 1));
            return;
        }
        if (e.key === 'Home') {
            e.preventDefault();
            setFocusedIndex(0);
            return;
        }
        if (e.key === 'End') {
            e.preventDefault();
            setFocusedIndex(rows.length - 1);
            return;
        }
        if (e.key === ' ' && hasSelection && focusedIndex !== null) {
            e.preventDefault();
            toggleRow(focusedIndex, e.shiftKey);
            return;
        }
        if (e.key === 'PageDown' && hasPaging) {
            e.preventDefault();
            if (canPageForward) onPageChange?.((page as number) + 1);
            return;
        }
        if (e.key === 'PageUp' && hasPaging) {
            e.preventDefault();
            if ((page as number) > 0) onPageChange?.((page as number) - 1);
        }
    };

    const labelOf = (row: T, index: number): string => {
        if (rowLabel) return rowLabel(row, index);
        const first = columns[0];
        if (first) {
            const rendered = first.render ? first.render(row, index) : (row as Record<string, unknown>)[first.key];
            if (typeof rendered === 'string' || typeof rendered === 'number') return String(rendered);
        }
        return keyOf(row, index);
    };

    const alignClass = (c: TerminalTableColumn<T>) => (c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left');
    const cellPad = tight ? 'px-2 py-1' : 'px-3 py-2';
    const headerPad = tight ? 'px-2 py-1.5' : 'px-3 py-2.5';
    // The studio look's boxes; undefined for the terminal look, so its DOM
    // is unchanged (no style attribute at all).
    const s = studioLook ? studioStyles(tight) : null;
    // A tree's rows need ids too: a parent's count button names its rows (aria-controls).
    const tree = rowDepth !== undefined || rowGroup !== undefined;
    const rowIdOf = (row: T, i: number): string | undefined => rowId?.(row, i) || (focusable || tree ? `${idBase}row-${i}` : undefined);
    const depthAt = (i: number) => Math.max(0, Math.floor(rowDepth?.(rows[i], i) ?? 0));
    // childIds: the ids of the rows directly under row i, while its group shows.
    const childIds = (i: number): string | undefined => {
        const d = depthAt(i);
        const ids: string[] = [];
        for (let j = i + 1; j < rows.length && depthAt(j) > d; j++) if (depthAt(j) === d + 1) ids.push(rowIdOf(rows[j], j) as string);
        return ids.length ? ids.join(' ') : undefined;
    };
    const colSpan = columns.length + (hasSelection ? 1 : 0) + (rowActions ? 1 : 0);

    // firstCell is the first column's content: with `renderDetails`, the
    // disclosure chevron before it.
    const firstCell = (rendered: ReactNode, c: TerminalTableColumn<T>, open: boolean, showDetails: boolean, detailsId: string, row: T, i: number, elide: boolean): ReactNode => {
        if (!expandable) return rendered;
        return (
            <span className="tux-xcell" style={{ display: 'flex', alignItems: 'center', justifyContent: c.align === 'right' ? 'flex-end' : c.align === 'center' ? 'center' : 'flex-start', gap: 8, minWidth: 0 }}>
                {/* A click on the button bubbles to the row, which calls onRowClick once. */}
                <button
                    type="button"
                    disabled={!onRowClick}
                    aria-expanded={open}
                    aria-controls={showDetails ? detailsId : undefined}
                    aria-label={labelOf(row, i)}
                    className={s ? 'tux-focus' : 'focus:outline-none focus-visible:ring-1 focus-visible:ring-midnight-accent/50'}
                    style={{ display: 'inline-flex', flex: 'none', alignItems: 'center', padding: 2, margin: -2, border: 0, background: 'transparent', color: 'inherit', font: 'inherit', cursor: onRowClick ? 'pointer' : 'default' }}
                >
                    <Chevron open={open} />
                </button>
                <span style={elide ? { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' } : undefined}>{rendered}</span>
            </span>
        );
    };

    const table = (
        <table className={s ? (stack ? 'tux-stack' : undefined) : 'w-full font-mono text-xs'} style={s?.table}>
            {columns.some((c) => c.width) && (
                <colgroup>
                    {hasSelection && <col style={{ width: 32 }} />}
                    {columns.map((c) => (
                        <col key={c.key} style={c.width != null ? { width: c.width } : undefined} />
                    ))}
                    {rowActions && <col />}
                </colgroup>
            )}
            <thead className={s ? headerClassName : cx(headerClassName ?? theme.bgSecondary, stickyHeader && 'sticky top-0 z-10')} style={s ? { ...s.thead, ...(stickyHeader ? s.sticky : null) } : undefined}>
                <tr>
                    {hasSelection && (
                        <th scope="col" className={s ? undefined : cx(headerPad, 'w-8')} style={s ? { ...s.th, width: 32 } : undefined}>
                            <TerminalCheckbox
                                checked={allOnPageSelected}
                                indeterminate={someOnPageSelected}
                                disabled={selectablePageKeys.length === 0}
                                onChange={toggleAllOnPage}
                                aria-label="Select all rows on this page"
                            />
                        </th>
                    )}
                    {columns.map((c) => {
                        const isSorted = sort?.key === c.key;
                        const ariaSort = c.sortable ? (isSorted ? (sort!.direction === 'asc' ? 'ascending' : 'descending') : 'none') : undefined;
                        return (
                            <th
                                key={c.key}
                                aria-sort={ariaSort}
                                className={s ? c.headerClassName : cx('whitespace-nowrap', headerPad, 'text-[10px] font-normal uppercase tracking-wider', theme.default.text.muted, alignClass(c), c.headerClassName)}
                                style={s ? { ...s.th, textAlign: c.align ?? 'left' } : undefined}
                            >
                                {c.sortable && onSortChange ? (
                                    <button
                                        type="button"
                                        onClick={() => toggleSort(c)}
                                        aria-label={`Sort by ${c.label ?? c.key}`}
                                        className={s ? 'tux-focus' : 'inline-flex items-center gap-1 uppercase tracking-wider hover:text-midnight-accent-bright'}
                                        style={s ? s.sortButton : undefined}
                                    >
                                        {c.label ?? c.key}
                                        {isSorted && <span aria-hidden="true">{sort!.direction === 'asc' ? '▲' : '▼'}</span>}
                                    </button>
                                ) : (
                                    c.label ?? c.key
                                )}
                            </th>
                        );
                    })}
                    {rowActions && <th className={s ? undefined : headerPad} style={s?.th} aria-label="Row actions" />}
                </tr>
            </thead>
            <tbody className={loading ? 'opacity-50 transition-opacity duration-150' : undefined}>
                {error != null && (
                    <tr>
                        <td colSpan={colSpan} className={s ? undefined : cx(cellPad, 'text-center')} style={s?.notice}>
                            <div className={s ? undefined : cx('flex items-center justify-center gap-3 py-2', theme.default.text.danger)} style={s ? s.error : undefined}>
                                <span>{error}</span>
                                {onRetry && (
                                    <TerminalButton size="small" variant="secondary" onClick={onRetry}>retry</TerminalButton>
                                )}
                            </div>
                        </td>
                    </tr>
                )}
                {error == null && rows.length === 0 && (
                    <tr>
                        <td colSpan={colSpan} className={s ? undefined : cx(tight ? 'px-2 py-2' : 'px-3 py-2', 'italic', theme.default.text.muted)} style={s?.notice}>{empty}</td>
                    </tr>
                )}
                {error == null && rows.map((row, i) => {
                    const key = keyOf(row, i);
                    const selectable = isSelectable(row);
                    const selected = hasSelection && selectedSet.has(key);
                    const disabledReason = !selectable ? selectionDisabledReason?.(row) : undefined;
                    const isFocused = focusedIndex === i;
                    const isActive = active !== null && key === active;
                    const open = expandable && expandedSet.has(key);
                    const details = open ? renderDetails(row, i) : null;
                    const showDetails = open && shows(details);
                    const detailsId = `${idBase}details-${i}`;
                    const last = i === rows.length - 1;
                    const depth = Math.max(0, Math.floor(rowDepth?.(row, i) ?? 0));
                    const group = rowGroup?.(row, i);
                    const hasGroup = !!group && group.count > 0;
                    // Open, the row and its details read as one block: one step down from the table.
                    const openBlock = open && !s ? theme.bgSecondary : undefined;

                    return (
                        <React.Fragment key={key}>
                        <tr
                            id={rowIdOf(row, i)}
                            ref={(el) => {
                                if (el) rowRefs.current.set(i, el);
                                else rowRefs.current.delete(i);
                            }}
                            onClick={onRowClick ? () => onRowClick(row, i) : undefined}
                            aria-selected={hasSelection ? selected : undefined}
                            aria-current={s && isActive ? 'true' : undefined}
                            data-depth={depth > 0 ? depth : undefined}
                            aria-level={tree ? depth + 1 : undefined}
                            className={s
                                ? cx('tux-row', onRowClick && 'tux-row-click', rowClassName && rowClassName(row, i))
                                : cx(
                                    'border-t',
                                    theme.border,
                                    onRowClick && `cursor-pointer ${theme.hover}`,
                                    selected && 'bg-midnight-elevated',
                                    isFocused && 'ring-1 ring-inset ring-midnight-accent/50',
                                    !selected && openBlock,
                                    rowClassName && rowClassName(row, i),
                                )}
                            style={s
                                ? { ...studioRow({ last: last && !showDetails, selected, active: isActive, focused: isFocused, open: showDetails }), ...(depth > 0 ? { '--tux-depth': depth } as React.CSSProperties : null) }
                                : undefined}
                        >
                            {hasSelection && (
                                <td className={s ? undefined : cellPad} style={s?.td} onClick={(e) => e.stopPropagation()} title={disabledReason}>
                                    <TerminalCheckbox
                                        checked={selected}
                                        disabled={!selectable}
                                        onChange={(e) => toggleRow(i, !!e.shiftKey)}
                                        aria-label={`Select ${labelOf(row, i)}`}
                                    />
                                </td>
                            )}
                            {columns.map((c, ci) => {
                                const rendered = c.render ? c.render(row, i) : String((row as Record<string, unknown>)[c.key] ?? '—');
                                const isPlainText = typeof rendered === 'string' || typeof rendered === 'number';
                                const elide = c.truncate ?? truncate;
                                return (
                                    <td
                                        key={c.key}
                                        data-label={s ? (c.label ?? c.key) : undefined}
                                        title={elide && isPlainText ? String(rendered) : undefined}
                                        className={s
                                            ? c.className
                                            : cx(
                                                elide ? 'max-w-0 truncate' : 'whitespace-nowrap',
                                                cellPad,
                                                theme.default.text.secondary,
                                                alignClass(c),
                                                c.className,
                                            )}
                                        style={s ? studioCell(s, c, elide) : undefined}
                                    >
                                        {ci === 0 && (depth > 0 || hasGroup) ? (
                                            <span className="tux-gcell" style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, paddingLeft: depth * 20 }}>
                                                {depth > 0 ? <span aria-hidden="true" className="tux-gcell-rule" style={{ alignSelf: 'stretch', flex: 'none', width: 2, minHeight: '1.2em', background: studio.line }} /> : null}
                                                <span style={{ display: 'flex', alignItems: 'center', minWidth: 0, flex: '0 1 auto' }}>
                                                    {firstCell(rendered, c, open, showDetails, detailsId, row, i, elide)}
                                                </span>
                                                {hasGroup ? (
                                                    <GroupToggle
                                                        count={group!.count}
                                                        open={group!.open}
                                                        noun={group!.noun}
                                                        ariaLabel={group!.label}
                                                        controls={group!.open ? childIds(i) : undefined}
                                                        onToggle={() => onGroupToggle?.(row, i)}
                                                    />
                                                ) : null}
                                            </span>
                                        ) : ci === 0 ? firstCell(rendered, c, open, showDetails, detailsId, row, i, elide) : rendered}
                                    </td>
                                );
                            })}
                            {rowActions && (
                                <td className={s ? undefined : cx('whitespace-nowrap', cellPad, 'text-right')} style={s ? { ...s.td, whiteSpace: 'nowrap', textAlign: 'right' } : undefined} onClick={(e) => e.stopPropagation()}>
                                    {rowActions(row, i)}
                                </td>
                            )}
                        </tr>
                        {showDetails && (
                            <tr
                                id={detailsId}
                                className={s ? 'tux-xdetails' : cx(selected ? 'bg-midnight-elevated' : openBlock)}
                                style={s ? { background: studioOpenBackground(selected), borderBottom: last ? undefined : `1px solid ${studio.rule}` } : undefined}
                            >
                                <td colSpan={colSpan} className={s ? undefined : cx(cellPad, 'whitespace-normal')} style={s ? { padding: tight ? '0 12px 12px' : '0 16px 16px', whiteSpace: 'normal' } : undefined}>
                                    {/* Zero intrinsic width: wide details never widen the table. In the
                                        studio look the box is a size container, so the details take its
                                        VISIBLE width (100cqi less the cell padding) and stay pinned at the
                                        left edge (sticky) while a wide table scrolls under them: no card
                                        is cut off at the right. */}
                                    <div className={s ? 'tux-xwrap' : undefined} style={s ? { position: 'sticky', left: tight ? 12 : 16, width: `calc(100cqi - ${tight ? 24 : 32}px)`, boxSizing: 'border-box' } : { width: 0, minWidth: '100%' }}>{details}</div>
                                </td>
                            </tr>
                        )}
                        </React.Fragment>
                    );
                })}
            </tbody>
        </table>
    );
    // Studio details take the width of the box through 100cqi. The size
    // container is this wrapper, not the scroll box: 100cqi on the scroll box
    // counts a classic scrollbar, and an open row would then widen the table.
    const body = expandable && s ? <div style={{ containerType: 'inline-size' }}>{table}</div> : table;

    const scrollProps = {
        style: maxHeight != null ? { maxHeight } : undefined,
        tabIndex: focusable ? 0 : undefined,
        role: focusable ? 'group' : undefined,
        'aria-busy': loading || undefined,
        'aria-activedescendant': focusable && focusedIndex !== null && rows[focusedIndex] !== undefined ? rowIdOf(rows[focusedIndex], focusedIndex) : undefined,
        onKeyDown: handleKeyDown,
    };

    // No footer → the component IS the scrolling div, exactly as it was before
    // paging existed. Anything else would change the layout of every existing
    // consumer for a feature they don't use.
    if (s) {
        const frame: React.CSSProperties = framed ? s.frame : { display: 'flex', flexDirection: 'column', minHeight: 0 };
        // Stacked (a phone), the header row is hidden: a sortable table shows a
        // SortControl above the rows instead (CSS shows it only while stacked).
        const sortable = columns.filter((c) => c.sortable);
        const stackSort = stack && onSortChange && sortable.length > 0 ? (
            <div className="tux-stack-sort" style={{ flex: 'none', padding: tight ? '8px 12px' : '10px 16px', borderBottom: `1px solid ${studio.line}`, background: studio.card }}>
                <SortControl
                    options={sortable.map((c) => ({ key: c.key, label: c.label ?? c.key }))}
                    value={sort ?? { key: sortable[0].key, direction: 'asc' }}
                    onChange={onSortChange}
                />
            </div>
        ) : null;
        return (
            <div className={cx('tux-table-box', className)} style={frame}>
                <ShellStyles />
                {stackSort}
                <div {...scrollProps} className={focusable ? 'tux-focus' : undefined} style={{ ...scrollProps.style, minHeight: 0, flex: '1 1 auto', overflow: 'auto' }}>
                    {body}
                </div>
                {hasPaging ? (
                    <PagingFooter
                        page={page as number}
                        pageSize={pageSize as number}
                        total={total}
                        hasMore={hasMore}
                        rowCount={rows.length}
                        onPageChange={onPageChange as (page: number) => void}
                        pageSizeOptions={pageSizeOptions}
                        onPageSizeChange={onPageSizeChange}
                        className={footerClassName}
                        studioLook
                    />
                ) : null}
            </div>
        );
    }

    if (!hasPaging) {
        return (
            <div
                {...scrollProps}
                className={cx('overflow-auto', focusable && 'focus:outline-none focus:ring-1 focus:ring-inset focus:ring-midnight-accent/50', className)}
            >
                {body}
            </div>
        );
    }

    return (
        <div className={cx('flex flex-col', className)}>
            <div
                {...scrollProps}
                className={cx('min-h-0 flex-1 overflow-auto', focusable && 'focus:outline-none focus:ring-1 focus:ring-inset focus:ring-midnight-accent/50')}
            >
                {body}
            </div>
            <PagingFooter
                page={page as number}
                pageSize={pageSize as number}
                total={total}
                hasMore={hasMore}
                rowCount={rows.length}
                onPageChange={onPageChange as (page: number) => void}
                pageSizeOptions={pageSizeOptions}
                onPageSizeChange={onPageSizeChange}
                className={footerClassName}
            />
        </div>
    );
}

export default TerminalTable;
