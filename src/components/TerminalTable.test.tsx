import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { TerminalTable, TerminalTableColumn } from './TerminalTable';

interface Row {
    id: string;
    name: string;
}

const columns: TerminalTableColumn<Row>[] = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: 'Name' },
];

const rowKey = (r: Row) => r.id;

const page1: Row[] = [{ id: '1', name: 'alpha' }, { id: '2', name: 'bravo' }, { id: '3', name: 'charlie' }];
const page2: Row[] = [{ id: '4', name: 'delta' }, { id: '5', name: 'echo' }];

// A small controlled harness: the table never owns selection or paging, so
// tests exercise it the way a real host would — state lives here, and every
// callback re-renders with the updated props.
function Harness({
    initialSelected = new Set<string>(),
    initialPage = 0,
    total,
    hasMore,
    onPageChangeSpy,
}: {
    initialSelected?: Set<string>;
    initialPage?: number;
    total?: number;
    hasMore?: boolean;
    onPageChangeSpy?: (page: number) => void;
}) {
    const [selected, setSelected] = useState(initialSelected);
    const [page, setPage] = useState(initialPage);
    const rows = page === 0 ? page1 : page2;

    return (
        <TerminalTable
            columns={columns}
            rows={rows}
            rowKey={rowKey}
            selectedKeys={selected}
            onSelectionChange={setSelected}
            page={page}
            pageSize={3}
            total={total}
            hasMore={hasMore}
            onPageChange={(p) => {
                setPage(p);
                onPageChangeSpy?.(p);
            }}
        />
    );
}

describe('TerminalTable — selection', () => {
    it('keeps selected keys across a page change', () => {
        render(<Harness initialSelected={new Set(['2'])} total={5} />);

        // row 2 (bravo) starts checked
        const checkboxes = screen.getAllByRole('checkbox');
        // index 0 = header, 1..3 = rows on page 1
        expect(checkboxes[2]).toHaveAttribute('aria-checked', 'true');

        // move to page 2 via the Next button
        fireEvent.click(screen.getByTitle('Next page'));
        expect(screen.getByText('delta')).toBeInTheDocument();

        // selection (key "2") isn't on this page, but is preserved in state —
        // going back should show it checked again.
        fireEvent.click(screen.getByTitle('Previous page'));
        const afterReturn = screen.getAllByRole('checkbox');
        expect(afterReturn[2]).toHaveAttribute('aria-checked', 'true');
    });

    it('header checkbox is tri-state: unchecked, mixed, then checked', () => {
        render(<Harness />);
        const header = screen.getByRole('checkbox', { name: 'Select all rows on this page' });
        expect(header).toHaveAttribute('aria-checked', 'false');

        const rowCheckboxes = screen.getAllByRole('checkbox').slice(1);
        fireEvent.click(rowCheckboxes[0]);
        expect(screen.getByRole('checkbox', { name: 'Select all rows on this page' })).toHaveAttribute('aria-checked', 'mixed');

        fireEvent.click(screen.getAllByRole('checkbox').slice(1)[1]);
        fireEvent.click(screen.getAllByRole('checkbox').slice(1)[2]);
        expect(screen.getByRole('checkbox', { name: 'Select all rows on this page' })).toHaveAttribute('aria-checked', 'true');
    });

    it('header checkbox selects/deselects every row on the current page only', () => {
        const onSelectionChange = vi.fn();
        render(
            <TerminalTable
                columns={columns}
                rows={page1}
                rowKey={rowKey}
                selectedKeys={new Set()}
                onSelectionChange={onSelectionChange}
            />,
        );
        fireEvent.click(screen.getByRole('checkbox', { name: 'Select all rows on this page' }));
        expect(onSelectionChange).toHaveBeenCalledWith(new Set(['1', '2', '3']));
    });

    it('shift-clicking a row checkbox selects the range within the page', () => {
        const onSelectionChange = vi.fn();
        render(
            <TerminalTable
                columns={columns}
                rows={page1}
                rowKey={rowKey}
                selectedKeys={new Set()}
                onSelectionChange={onSelectionChange}
            />,
        );
        const rowCheckboxes = screen.getAllByRole('checkbox').slice(1);
        fireEvent.click(rowCheckboxes[0]); // anchor at row 0
        // onSelectionChange fired with {1}; simulate the host committing it by
        // re-rendering isn't needed for the anchor to be remembered internally.
        fireEvent.click(rowCheckboxes[2], { shiftKey: true });
        const lastCall = onSelectionChange.mock.calls[onSelectionChange.mock.calls.length - 1][0] as Set<string>;
        expect([...lastCall].sort()).toEqual(['1', '2', '3']);
    });

    it('a row that fails isRowSelectable cannot be toggled and shows the disabled reason', () => {
        const onSelectionChange = vi.fn();
        render(
            <TerminalTable
                columns={columns}
                rows={page1}
                rowKey={rowKey}
                selectedKeys={new Set()}
                onSelectionChange={onSelectionChange}
                isRowSelectable={(r) => r.id !== '2'}
                selectionDisabledReason={(r) => (r.id === '2' ? 'locked' : undefined)}
            />,
        );
        const rowCheckboxes = screen.getAllByRole('checkbox').slice(1);
        expect(rowCheckboxes[1]).toBeDisabled();
        fireEvent.click(rowCheckboxes[1]);
        expect(onSelectionChange).not.toHaveBeenCalled();
        expect(screen.getByTitle('locked')).toBeInTheDocument();
    });
});

describe('TerminalTable — paging', () => {
    it('shows "N–M of TOTAL" and hides Last when total is known', () => {
        render(<Harness total={5} />);
        expect(screen.getByText('1–3 of 5')).toBeInTheDocument();
        expect(screen.getByTitle('Last page')).toBeInTheDocument();
    });

    it('shows "N–M" with no total and enables Next while hasMore, hiding Last', () => {
        render(<Harness hasMore />);
        expect(screen.getByText('1–3')).toBeInTheDocument();
        expect(screen.queryByText(/of/)).not.toBeInTheDocument();
        expect(screen.queryByTitle('Last page')).not.toBeInTheDocument();
        expect(screen.getByTitle('Next page')).toBeEnabled();
    });

    it('disables Next when hasMore is false and total is unknown', () => {
        render(<Harness hasMore={false} />);
        expect(screen.getByTitle('Next page')).toBeDisabled();
    });

    it('PageDown/PageUp on the table change the page', () => {
        const onPageChangeSpy = vi.fn();
        render(<Harness total={5} onPageChangeSpy={onPageChangeSpy} />);
        const table = screen.getByRole('group');
        fireEvent.keyDown(table, { key: 'PageDown' });
        expect(onPageChangeSpy).toHaveBeenCalledWith(1);
        fireEvent.keyDown(table, { key: 'PageUp' });
        expect(onPageChangeSpy).toHaveBeenCalledWith(0);
    });
});

describe('TerminalTable — states', () => {
    it('renders the error message with a retry button', () => {
        const onRetry = vi.fn();
        render(
            <TerminalTable columns={columns} rows={[]} rowKey={rowKey} error="fetch failed" onRetry={onRetry} />,
        );
        expect(screen.getByText('fetch failed')).toBeInTheDocument();
        fireEvent.click(screen.getByText('retry'));
        expect(onRetry).toHaveBeenCalled();
    });

    it('dims the body while loading without dropping the previous rows', () => {
        const { container } = render(
            <TerminalTable columns={columns} rows={page1} rowKey={rowKey} loading />,
        );
        expect(screen.getByText('alpha')).toBeInTheDocument();
        expect(container.querySelector('tbody')).toHaveClass('opacity-50');
    });

    it('renders a custom empty node when there are no rows', () => {
        render(<TerminalTable columns={columns} rows={[]} rowKey={rowKey} empty={<span>nothing here</span>} />);
        expect(screen.getByText('nothing here')).toBeInTheDocument();
    });
});

const lastSelection = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls[spy.mock.calls.length - 1][0] as Set<string>;

// ── back-compat ────────────────────────────────────────────────────────────
// Every prop that existed on v0.3.12 must behave exactly as it did when none
// of the new props are passed. Consumers (statefs ui/user-ui) render the old
// shape today, so this pins the DOM it produced: one scrolling <div>, no tab
// stop, no checkbox column, no footer, cells that keep their full width and
// scroll rather than eliding.
describe('TerminalTable — back-compat with the pre-selection table', () => {
    const classesOf = (el: Element) => [...el.classList].sort();

    it('renders the historical DOM for the historical props', () => {
        const onRowClick = vi.fn();
        const { container } = render(
            <TerminalTable
                className="border border-midnight-border"
                columns={[{ key: 'id', label: 'ID' }, { key: 'name', align: 'right', className: 'text-midnight-accent' }]}
                rows={page1}
                rowKey={rowKey}
                empty="no nodes"
                stickyHeader
                maxHeight={224}
                onRowClick={onRowClick}
            />,
        );

        // the component IS the scrolling div — no wrapper, no tab stop, no role
        const root = container.firstElementChild as HTMLElement;
        expect(root.tagName).toBe('DIV');
        expect(classesOf(root)).toEqual(['border', 'border-midnight-border', 'overflow-auto'].sort());
        expect(root).not.toHaveAttribute('tabindex');
        expect(root).not.toHaveAttribute('role');
        expect(root).not.toHaveAttribute('aria-busy');
        expect(root.style.maxHeight).toBe('224px');

        // no selection column and no pager
        expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
        expect(screen.queryByTitle('Next page')).not.toBeInTheDocument();

        expect(classesOf(container.querySelector('thead')!)).toEqual(['bg-midnight-surface', 'sticky', 'top-0', 'z-10'].sort());
        expect(classesOf(container.querySelector('th')!)).toEqual(
            ['whitespace-nowrap', 'px-2', 'py-1.5', 'text-[10px]', 'font-normal', 'uppercase', 'tracking-wider', 'text-midnight-text-subdued', 'text-left'].sort(),
        );

        const tr = container.querySelector('tbody tr')!;
        expect(classesOf(tr)).toEqual(
            ['border-t', 'border-midnight-border', 'cursor-pointer', 'hover:bg-midnight-elevated', 'hover:text-midnight-text-primary'].sort(),
        );

        const tds = tr.querySelectorAll('td');
        expect(classesOf(tds[0])).toEqual(['whitespace-nowrap', 'px-2', 'py-1', 'text-midnight-text-secondary', 'text-left'].sort());
        expect(tds[0]).not.toHaveAttribute('title'); // cells only elide when `truncate` asks
        expect(classesOf(tds[1])).toEqual(['whitespace-nowrap', 'px-2', 'py-1', 'text-midnight-text-secondary', 'text-right', 'text-midnight-accent'].sort());

        fireEvent.click(tr);
        expect(onRowClick).toHaveBeenCalledWith(page1[0], 0);
    });

    it('defaults rowKey to the index and renders header/empty exactly as before', () => {
        const { container } = render(<TerminalTable columns={columns} rows={[]} />);
        const td = container.querySelector('tbody td')!;
        expect(classesOf(td)).toEqual(['px-2', 'py-2', 'italic', 'text-midnight-text-subdued'].sort());
        expect(td).toHaveTextContent('no rows');
        expect(td).toHaveAttribute('colspan', '2');
    });

    it('opts into eliding only when asked', () => {
        const { container } = render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} truncate />);
        const td = container.querySelector('tbody td')!;
        expect(classesOf(td)).toEqual(['max-w-0', 'truncate', 'px-2', 'py-1', 'text-midnight-text-secondary', 'text-left'].sort());
        expect(td).toHaveAttribute('title', '1');
    });
});

// ── selection edge cases ───────────────────────────────────────────────────
describe('TerminalTable — selection edge cases', () => {
    it('a shift range skips rows that are not selectable', () => {
        const onSelectionChange = vi.fn();
        render(
            <TerminalTable
                columns={columns}
                rows={page1}
                rowKey={rowKey}
                selectedKeys={new Set()}
                onSelectionChange={onSelectionChange}
                isRowSelectable={(r) => r.id !== '2'}
            />,
        );
        const boxes = screen.getAllByRole('checkbox').slice(1);
        fireEvent.click(boxes[0]);
        fireEvent.click(boxes[2], { shiftKey: true });
        const calls = onSelectionChange.mock.calls;
        const last = calls[calls.length - 1][0] as Set<string>;
        expect([...last].sort()).toEqual(['1', '3']); // "2" is locked and stays out
    });

    it('does not carry the shift anchor across a page change', () => {
        const onSelectionChange = vi.fn();
        const { rerender } = render(
            <TerminalTable columns={columns} rows={page1} rowKey={rowKey} selectedKeys={new Set()} onSelectionChange={onSelectionChange} />,
        );
        fireEvent.click(screen.getAllByRole('checkbox')[1]); // anchor on page 1, row 0

        rerender(<TerminalTable columns={columns} rows={page2} rowKey={rowKey} selectedKeys={new Set()} onSelectionChange={onSelectionChange} />);
        fireEvent.click(screen.getAllByRole('checkbox')[2], { shiftKey: true }); // page 2, row 1

        const calls = onSelectionChange.mock.calls;
        const last = calls[calls.length - 1][0] as Set<string>;
        expect([...last]).toEqual(['5']); // just the clicked row, not a range from a page that is gone
    });

    it('labels each row checkbox with the row it selects', () => {
        render(
            <TerminalTable columns={columns} rows={page1} rowKey={rowKey} selectedKeys={new Set()} onSelectionChange={vi.fn()} />,
        );
        expect(screen.getByRole('checkbox', { name: 'Select 1' })).toBeInTheDocument();
    });

    it('rowLabel overrides the derived checkbox label', () => {
        render(
            <TerminalTable
                columns={columns}
                rows={page1}
                rowKey={rowKey}
                rowLabel={(r) => r.name}
                selectedKeys={new Set()}
                onSelectionChange={vi.fn()}
            />,
        );
        expect(screen.getByRole('checkbox', { name: 'Select alpha' })).toBeInTheDocument();
    });

    it('the header checkbox counts only selectable rows on the page', () => {
        render(
            <TerminalTable
                columns={columns}
                rows={page1}
                rowKey={rowKey}
                selectedKeys={new Set(['1', '3'])}
                onSelectionChange={vi.fn()}
                isRowSelectable={(r) => r.id !== '2'}
            />,
        );
        // 1 and 3 are the only selectable rows and both are selected → fully checked
        expect(screen.getByRole('checkbox', { name: 'Select all rows on this page' })).toHaveAttribute('aria-checked', 'true');
    });
});

// ── keyboard ───────────────────────────────────────────────────────────────
describe('TerminalTable — keyboard', () => {
    const renderKeyboard = (onSelectionChange = vi.fn()) => {
        render(
            <TerminalTable columns={columns} rows={page1} rowKey={rowKey} selectedKeys={new Set()} onSelectionChange={onSelectionChange} />,
        );
        return { table: screen.getByRole('group'), onSelectionChange };
    };

    it('is a single tab stop', () => {
        const { table } = renderKeyboard();
        expect(table).toHaveAttribute('tabindex', '0');
        expect(screen.getAllByRole('row').every((r) => !r.hasAttribute('tabindex'))).toBe(true);
    });

    it('Space toggles the focused row; Arrow/Home/End move the roving focus', () => {
        const { table, onSelectionChange } = renderKeyboard();
        fireEvent.keyDown(table, { key: 'ArrowDown' }); // row 0
        fireEvent.keyDown(table, { key: 'ArrowDown' }); // row 1
        fireEvent.keyDown(table, { key: ' ' });
        expect(onSelectionChange).toHaveBeenCalledWith(new Set(['2']));

        fireEvent.keyDown(table, { key: 'End' });
        fireEvent.keyDown(table, { key: ' ' });
        expect(lastSelection(onSelectionChange)).toEqual(new Set(['3']));

        fireEvent.keyDown(table, { key: 'Home' });
        fireEvent.keyDown(table, { key: ' ' });
        expect(lastSelection(onSelectionChange)).toEqual(new Set(['1']));
    });

    it('points aria-activedescendant at the focused row', () => {
        const { table } = renderKeyboard();
        expect(table).not.toHaveAttribute('aria-activedescendant');
        fireEvent.keyDown(table, { key: 'ArrowDown' });
        const active = table.getAttribute('aria-activedescendant')!;
        expect(document.getElementById(active)).toBe(screen.getAllByRole('row')[1]); // [0] is the header row
    });

    it('keeps the focus on a real row when the page shrinks under it', () => {
        const { rerender } = render(
            <TerminalTable columns={columns} rows={page1} rowKey={rowKey} selectedKeys={new Set()} onSelectionChange={vi.fn()} />,
        );
        const table = screen.getByRole('group');
        fireEvent.keyDown(table, { key: 'End' }); // row 2 of 3
        rerender(<TerminalTable columns={columns} rows={page1.slice(0, 2)} rowKey={rowKey} selectedKeys={new Set()} onSelectionChange={vi.fn()} />);
        const active = table.getAttribute('aria-activedescendant')!;
        expect(document.getElementById(active)).toBe(screen.getAllByRole('row')[2]); // the new last row, not a hole
    });

    it('PageDown stops at the end when total is unknown and hasMore is false', () => {
        const onPageChange = vi.fn();
        render(
            <TerminalTable columns={columns} rows={page1} rowKey={rowKey} page={0} pageSize={3} hasMore={false} onPageChange={onPageChange} />,
        );
        fireEvent.keyDown(screen.getByRole('group'), { key: 'PageDown' });
        expect(onPageChange).not.toHaveBeenCalled();
    });

    it('PageDown advances when total is unknown but hasMore is true', () => {
        const onPageChange = vi.fn();
        render(
            <TerminalTable columns={columns} rows={page1} rowKey={rowKey} page={0} pageSize={3} hasMore onPageChange={onPageChange} />,
        );
        fireEvent.keyDown(screen.getByRole('group'), { key: 'PageDown' });
        expect(onPageChange).toHaveBeenCalledWith(1);
    });
});

// ── controlled paging edge cases ───────────────────────────────────────────
describe('TerminalTable — paging edge cases', () => {
    const paged = (props: Partial<React.ComponentProps<typeof TerminalTable<Row>>>) => (
        <TerminalTable columns={columns} rows={page1} rowKey={rowKey} page={0} pageSize={3} onPageChange={vi.fn()} {...props} />
    );

    it('asks for the last valid page exactly once when total shrinks under the current page', () => {
        const onPageChange = vi.fn();
        const { rerender } = render(paged({ page: 5, total: 100, onPageChange }));
        expect(onPageChange).not.toHaveBeenCalled();

        // the filter narrowed: 12 rows → pages 0..3, and we are on page 5
        rerender(paged({ page: 5, total: 12, onPageChange }));
        expect(onPageChange).toHaveBeenCalledTimes(1);
        expect(onPageChange).toHaveBeenCalledWith(3);

        // a host that ignores it must not be asked again in a loop
        rerender(paged({ page: 5, total: 12, onPageChange }));
        rerender(paged({ page: 5, total: 12, onPageChange }));
        expect(onPageChange).toHaveBeenCalledTimes(1);
    });

    it('keeps the first visible row in view when the page size changes', () => {
        const onPageChange = vi.fn();
        const onPageSizeChange = vi.fn();
        render(paged({ page: 4, pageSize: 25, total: 1000, onPageChange, onPageSizeChange, pageSizeOptions: [25, 50, 100] }));
        // row 100 is the first on screen; at 50/page that is page 2
        fireEvent.change(screen.getByRole('combobox'), { target: { value: '50' } });
        expect(onPageSizeChange).toHaveBeenCalledWith(50);
        expect(onPageChange).toHaveBeenCalledWith(2);
    });

    it('leaves the page alone when the first visible row stays on it', () => {
        const onPageChange = vi.fn();
        render(paged({ page: 0, pageSize: 25, total: 1000, onPageChange, onPageSizeChange: vi.fn(), pageSizeOptions: [25, 50] }));
        fireEvent.change(screen.getByRole('combobox'), { target: { value: '50' } });
        expect(onPageChange).not.toHaveBeenCalled();
    });
});

// ── rows that open in place ─────────────────────────────────────────────────
// renderDetails + expandedKeys make the table a disclosure list. The host
// owns the open set and toggles it in onRowClick.
describe('TerminalTable — rows that open in place', () => {
    function Open({ look, stack, initial = [] as string[], withActions = false, onAction = () => {} }: { look?: 'studio'; stack?: boolean; initial?: string[]; withActions?: boolean; onAction?: () => void }) {
        const [open, setOpen] = useState(new Set<string>(initial));
        return (
            <TerminalTable
                look={look}
                stack={stack}
                columns={columns}
                rows={page1}
                rowKey={rowKey}
                rowId={(r) => `row-${r.id}`}
                expandedKeys={open}
                onRowClick={(r) => setOpen((prev) => { const n = new Set(prev); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })}
                renderDetails={(r) => <button type="button" data-testid={`d-${r.id}`}>detail of {r.name}</button>}
                rowActions={withActions ? (r) => <button type="button" onClick={onAction}>act {r.name}</button> : undefined}
            />
        );
    }
    const rowEl = (id: string) => document.getElementById(`row-${id}`) as HTMLElement;
    const toggleOf = (id: string) => rowEl(id).querySelector('button[aria-expanded]') as HTMLButtonElement;
    const detailsOf = (id: string) => document.getElementById(toggleOf(id).getAttribute('aria-controls')!) as HTMLElement;
    // Selection on, the box focused: a host with a chevron button per row, an input, a button and a textarea in the details.
    function WithControls({ look, onSave = () => {}, withSelection = true, initial = ['1'] }: { look?: 'studio'; onSave?: () => void; withSelection?: boolean; initial?: string[] }) {
        const [open, setOpen] = useState(new Set<string>(initial));
        const [sel, setSel] = useState(new Set<string>());
        return (
            <>
                <TerminalTable
                    look={look}
                    columns={columns}
                    rows={page1}
                    rowKey={rowKey}
                    rowId={(r) => `row-${r.id}`}
                    expandedKeys={open}
                    onRowClick={(r) => setOpen((prev) => { const n = new Set(prev); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })}
                    selectedKeys={withSelection ? sel : undefined}
                    onSelectionChange={withSelection ? setSel : undefined}
                    renderDetails={() => (<><input data-testid="in" /><textarea data-testid="ta" defaultValue="a" /><button type="button" onClick={onSave}>save</button></>)}
                />
                <output data-testid="sel">{Array.from(sel).join(',')}</output>
            </>
        );
    }

    it('shows details only for open rows, and toggles on click', () => {
        render(<Open />);
        expect(screen.queryByText(/detail of/)).toBeNull();
        fireEvent.click(screen.getByText('alpha'));
        expect(screen.getByText('detail of alpha')).toBeInTheDocument();
        expect(screen.queryByText('detail of bravo')).toBeNull();
        fireEvent.click(screen.getByText('bravo'));
        expect(screen.getByText('detail of alpha')).toBeInTheDocument(); // several rows can be open
        expect(screen.getByText('detail of bravo')).toBeInTheDocument();
        fireEvent.click(screen.getByText('alpha'));
        expect(screen.queryByText('detail of alpha')).toBeNull();
    });

    it('opens a row from its chevron button: click, Enter and Space on a native button', () => {
        const onRowClick = vi.fn();
        render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={[]} renderDetails={() => 'x'} onRowClick={onRowClick} />);
        fireEvent.click(toggleOf('2'));
        expect(onRowClick).toHaveBeenCalledTimes(1); // the click bubbles to the row once: no double toggle
        expect(onRowClick).toHaveBeenCalledWith(page1[1], 1);
        fireEvent.click(rowEl('2'));
        expect(onRowClick).toHaveBeenCalledTimes(2); // the row stays the mouse shortcut
    });

    it('toggles from the keyboard through a native button, and the row is not a tab stop', () => {
        // jsdom does not turn Enter or Space into a click; a native button does it in a browser.
        // So: the control is a real button the table leaves alone, and the row has no key handler of its own.
        render(<Open />);
        const button = toggleOf('2');
        expect(button.tagName).toBe('BUTTON');
        expect(button).toHaveAttribute('type', 'button');
        expect(rowEl('2')).not.toHaveAttribute('tabindex');
        for (const key of ['Enter', ' ']) expect(fireEvent.keyDown(button, { key })).toBe(true);
        expect(screen.queryByText('detail of bravo')).toBeNull(); // a key on the row itself toggles nothing
        fireEvent.keyDown(rowEl('2'), { key: 'Enter' });
        fireEvent.keyDown(rowEl('2'), { key: ' ' });
        expect(screen.queryByText('detail of bravo')).toBeNull();
        fireEvent.click(button);
        expect(screen.getByText('detail of bravo')).toBeInTheDocument();
    });

    it('the tab stops are the box, the checkboxes and one button per row', () => {
        render(<WithControls initial={[]} />);
        const stops = Array.from(document.querySelectorAll<HTMLElement>('[tabindex="0"], button:not(:disabled), input:not(:disabled)'));
        expect(stops.filter((e) => e.getAttribute('role') === 'group')).toHaveLength(1);
        expect(stops.filter((e) => e.tagName === 'TR')).toHaveLength(0);
        expect(stops.filter((e) => e.matches('input[type=checkbox]'))).toHaveLength(4); // header + 3 rows
        expect(stops.filter((e) => e.matches('button[aria-expanded]'))).toHaveLength(3);
        expect(document.querySelectorAll('tbody tr[tabindex]')).toHaveLength(0);
    });

    it('names the button by the row label: rowLabel, else the first cell', () => {
        const { unmount } = render(<Open />);
        expect(toggleOf('1')).toHaveAccessibleName('1');
        unmount();
        render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={[]} renderDetails={() => 'x'} onRowClick={() => {}} rowLabel={(r) => `row ${r.name}`} />);
        expect(toggleOf('1')).toHaveAccessibleName('row alpha');
    });

    it('leaves a key pressed inside the row to the control that has it', () => {
        render(<Open withActions initial={['1']} />);
        fireEvent.keyDown(screen.getByText('act alpha'), { key: 'Enter' });
        fireEvent.keyDown(screen.getByTestId('d-1'), { key: ' ' });
        expect(screen.getByText('detail of alpha')).toBeInTheDocument();
    });

    it('puts aria-expanded on the button, never on the row; aria-controls only while details show', () => {
        render(<Open initial={['1']} />);
        for (const id of ['1', '2']) {
            expect(rowEl(id)).not.toHaveAttribute('aria-expanded');
            expect(rowEl(id)).not.toHaveAttribute('aria-controls');
        }
        expect(toggleOf('2')).toHaveAttribute('aria-expanded', 'false');
        expect(toggleOf('2')).not.toHaveAttribute('aria-controls');
        expect(toggleOf('1')).toHaveAttribute('aria-expanded', 'true');
        const cell = detailsOf('1');
        expect(cell).not.toBeNull();
        expect(cell.tagName).toBe('TR');
        expect(cell).toHaveTextContent('detail of alpha');
        expect(cell.querySelector('td')).toHaveAttribute('colspan', '2');
        expect(cell.previousElementSibling).toBe(rowEl('1'));
    });

    it('gives an open row with empty details aria-expanded but no details row', () => {
        render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={['1']} onRowClick={() => {}} renderDetails={() => null} />);
        expect(toggleOf('1')).toHaveAttribute('aria-expanded', 'true');
        expect(toggleOf('1')).not.toHaveAttribute('aria-controls');
        expect(document.querySelectorAll('tbody tr')).toHaveLength(3);
    });

    it('colSpan covers the selection column and the actions column', () => {
        const { unmount } = render(<WithControls />);
        expect(detailsOf('1').querySelector('td')).toHaveAttribute('colspan', '3');
        unmount();
        render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} selectedKeys={[]} onSelectionChange={() => {}} rowActions={() => 'a'} expandedKeys={['1']} onRowClick={() => {}} renderDetails={() => 'x'} />);
        expect(detailsOf('1').querySelector('td')).toHaveAttribute('colspan', '4');
    });

    it('typing in an input inside the details changes no selection', () => {
        render(<WithControls />);
        fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowDown' }); // the table's cursor is on row 1
        const input = screen.getByTestId('in');
        for (const key of ['a', ' ', 'b', ' ']) expect(fireEvent.keyDown(input, { key }), key).toBe(true); // not prevented: the character types
        expect(screen.getByTestId('sel')).toHaveTextContent('');
    });

    it('Space on a button inside the details is left to the button, and selects nothing', () => {
        render(<WithControls />);
        fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowDown' });
        // Not prevented, so the browser clicks the native button.
        expect(fireEvent.keyDown(screen.getByText('save'), { key: ' ' })).toBe(true);
        expect(screen.getByTestId('sel')).toHaveTextContent('');
    });

    it('Space on the chevron button is left to the button, and does not select the row', () => {
        render(<WithControls initial={[]} />);
        fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowDown' });
        expect(fireEvent.keyDown(toggleOf('1'), { key: ' ' })).toBe(true);
        expect(screen.getByTestId('sel')).toHaveTextContent('');
        fireEvent.click(toggleOf('1'));
        expect(toggleOf('1')).toHaveAttribute('aria-expanded', 'true');
    });

    it('arrow, Home, End and Page keys in a textarea inside the details are not taken', () => {
        const onPageChange = vi.fn();
        render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} page={1} pageSize={3} total={9} onPageChange={onPageChange} expandedKeys={['1']} onRowClick={() => {}} renderDetails={() => <textarea data-testid="ta" />} />);
        const ta = screen.getByTestId('ta');
        for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp', ' ']) {
            const notPrevented = fireEvent.keyDown(ta, { key });
            expect(notPrevented, key).toBe(true);
        }
        expect(onPageChange).not.toHaveBeenCalled();
        expect(screen.getByRole('group')).not.toHaveAttribute('aria-activedescendant');
    });

    it('the box and a body row still own the table keys', () => {
        const { unmount } = render(<WithControls />);
        const group = screen.getByRole('group');
        expect(fireEvent.keyDown(group, { key: 'ArrowDown' })).toBe(false);
        expect(group).toHaveAttribute('aria-activedescendant', 'row-1');
        fireEvent.keyDown(group, { key: ' ' });
        expect(screen.getByTestId('sel')).toHaveTextContent('1');
        expect(fireEvent.keyDown(rowEl('2'), { key: 'ArrowDown' })).toBe(false);
        expect(group).toHaveAttribute('aria-activedescendant', 'row-2');
        unmount();
    });

    it('a key from a checkbox or the details row is not the box\'s', () => {
        render(<WithControls />);
        const group = screen.getByRole('group');
        expect(fireEvent.keyDown(screen.getByLabelText('Select 1'), { key: 'ArrowDown' })).toBe(true);
        expect(fireEvent.keyDown(detailsOf('1'), { key: 'ArrowDown' })).toBe(true);
        expect(group).not.toHaveAttribute('aria-activedescendant');
    });

    it('rowId returning an empty string falls back to the generated id', () => {
        render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} rowId={() => ''} selectedKeys={[]} onSelectionChange={() => {}} />);
        const group = screen.getByRole('group');
        fireEvent.keyDown(group, { key: 'ArrowDown' });
        const id = group.getAttribute('aria-activedescendant');
        expect(id).toBeTruthy();
        expect(document.getElementById(id!)).toBe(document.querySelector('tbody tr'));
        expect(document.querySelector('tbody tr[id=""]')).toBeNull();
    });

    it('does not toggle from a rowActions cell', () => {
        const onAction = vi.fn();
        render(<Open withActions onAction={onAction} />);
        fireEvent.click(screen.getByText('act alpha'));
        expect(onAction).toHaveBeenCalledTimes(1);
        expect(screen.queryByText(/detail of/)).toBeNull();
    });

    it('does not toggle from a click inside the details', () => {
        render(<Open initial={['1']} />);
        fireEvent.click(screen.getByTestId('d-1'));
        expect(screen.getByText('detail of alpha')).toBeInTheDocument();
    });

    it('puts rowId on the row, for a deep link', () => {
        render(<Open />);
        expect(rowEl('3').tagName).toBe('TR');
        expect(rowEl('3')).toHaveTextContent('charlie');
    });

    it('keeps the selection column and its activedescendant id working with rowId', () => {
        render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} selectedKeys={new Set()} onSelectionChange={() => {}} expandedKeys={[]} renderDetails={() => 'x'} onRowClick={() => {}} />);
        const group = screen.getByRole('group');
        fireEvent.keyDown(group, { key: 'ArrowDown' });
        expect(group).toHaveAttribute('aria-activedescendant', 'row-1');
    });

    it('takes expandedKeys as an array, and the index is the key without a rowKey', () => {
        render(<TerminalTable columns={columns} rows={page1} expandedKeys={[1]} renderDetails={(r) => `more ${r.name}`} />);
        expect(screen.getByText('more bravo')).toBeInTheDocument();
        expect(screen.queryByText('more alpha')).toBeNull();
    });

    it('draws a chevron in the first cell only', () => {
        const { container } = render(<Open initial={['1']} />);
        const chevrons = container.querySelectorAll('.tux-chevron');
        expect(chevrons).toHaveLength(3);
        expect(rowEl('1').querySelector('td')!.querySelector('.tux-chevron')).toHaveAttribute('data-open', 'true');
        expect(rowEl('2').querySelectorAll('.tux-chevron')).toHaveLength(1);
    });

    it('studio look: an open row and its details sit one step down, and a closed row keeps its own', () => {
        render(<Open look="studio" initial={['1']} />);
        expect(rowEl('1').style.background).toContain('--studio-ground');
        expect(detailsOf('1').style.background).toContain('--studio-ground');
        expect(rowEl('2').style.background).toBe('');
        expect(rowEl('1').style.borderBottom).toBe(''); // one block: no rule between
    });

    it('stack mode: the details still show under the stacked row', () => {
        const { container } = render(<Open look="studio" stack initial={['2']} />);
        expect(container.querySelector('table')!.className).toBe('tux-stack');
        const details = detailsOf('2');
        expect(details.className).toBe('tux-xdetails');
        expect(details.previousElementSibling).toBe(rowEl('2'));
        expect(screen.getByText('detail of bravo')).toBeInTheDocument();
    });

    it('wraps the details so that wide details cannot widen the table', () => {
        render(<Open initial={['1']} />);
        const wrap = screen.getByTestId('d-1').parentElement as HTMLElement;
        expect(wrap.style.width).toBe('0px');
        expect(wrap.style.minWidth).toBe('100%');
    });

    it('studio: the details take the visible width of the box and stay pinned, so a wide table cuts none off', () => {
        const { container } = render(<Open look="studio" initial={['1']} />);
        expect(container.querySelector('.tux-table-box')).not.toBeNull();
        const wrap = screen.getByTestId('d-1').parentElement as HTMLElement;
        expect(wrap.style.position).toBe('sticky');
        expect(wrap.style.left).toBe('16px');
        expect(wrap.style.width).toMatch(/100cqi/);
        expect(wrap.style.width).toMatch(/-\s?32px|- 32px/);
    });

    it('studio: the size container is a wrapper around the table, only with renderDetails', () => {
        const { container, unmount } = render(<Open look="studio" initial={['1']} />);
        const table = container.querySelector('table')!;
        const wrapper = table.parentElement as HTMLElement;
        expect(wrapper.style.containerType).toBe('inline-size');
        const scroller = wrapper.parentElement as HTMLElement;
        expect(scroller.style.containerType).toBe(''); // not the scroll box: 100cqi there counts a classic scrollbar
        expect(scroller.style.overflow).toBe('auto');
        expect(wrapper.contains(screen.getByTestId('d-1'))).toBe(true); // 100cqi in the details reads this wrapper
        unmount();
        const plain = render(<TerminalTable look="studio" columns={columns} rows={page1} rowKey={rowKey} />);
        const t = plain.container.querySelector('table')!;
        expect((t.parentElement as HTMLElement).style.overflow).toBe('auto'); // table sits straight in the scroll box
    });

    it('stack mode: the details wrapper and the first cell drop their pinned layout', () => {
        render(<Open look="studio" stack initial={['1']} />);
        expect(screen.getByTestId('d-1').parentElement).toHaveClass('tux-xwrap');
        const css = Array.from(document.querySelectorAll('style')).map((e) => e.textContent).join('');
        expect(css).toMatch(/\.tux-stack \.tux-xwrap\{width:auto!important;position:static!important\}/);
        expect(css).toMatch(/\.tux-stack td > \.tux-xcell\{justify-content:flex-start!important\}/);
    });

    it('the chevron cell follows the first column\'s align', () => {
        const cell = (align?: 'left' | 'right' | 'center') => {
            const { container, unmount } = render(<TerminalTable columns={[{ key: 'id', label: 'ID', align }, { key: 'name' }]} rows={page1} rowKey={rowKey} expandedKeys={[]} renderDetails={() => 'x'} onRowClick={() => {}} />);
            const v = (container.querySelector('.tux-xcell') as HTMLElement).style.justifyContent;
            unmount();
            return v;
        };
        expect(cell()).toBe('flex-start');
        expect(cell('left')).toBe('flex-start');
        expect(cell('right')).toBe('flex-end');
        expect(cell('center')).toBe('center');
    });

    it('studio: an open row keeps the active accent bar, and a checked open row its own step', () => {
        const Rows = (p: { selected?: string[]; active?: string }) => (
            <TerminalTable look="studio" columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={['1', '2']} renderDetails={() => 'x'} onRowClick={() => {}}
                selectedKeys={p.selected ?? []} onSelectionChange={() => {}} activeKey={p.active} />
        );
        const { unmount } = render(<Rows active="1" />);
        expect(rowEl('1').style.boxShadow).toContain('inset 3px 0 0');
        expect(rowEl('1').style.background).toContain('--studio-ground'); // open step, with the bar
        expect(rowEl('2').style.boxShadow).toBe('');
        unmount();
        render(<Rows selected={['1']} />);
        expect(rowEl('1').style.background).toContain('--studio-row-selected');
        expect(detailsOf('1').style.background).toContain('--studio-row-selected'); // one block with the row
        expect(rowEl('2').style.background).toContain('--studio-ground');
    });

    it('studio: an open row that is active, selected and focused keeps the bar and the focus ring together', () => {
        render(<TerminalTable look="studio" columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={['1']} renderDetails={() => 'x'} onRowClick={() => {}} selectedKeys={['1']} onSelectionChange={() => {}} activeKey="1" />);
        fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowDown' });
        expect(rowEl('1').style.boxShadow).toContain('inset 3px 0 0');
        expect(rowEl('1').style.boxShadow).toContain('inset 0 0 0 1px');
    });

    it('an open focused row keeps its focus ring (studio and terminal)', () => {
        for (const look of [undefined, 'studio'] as const) {
            const { unmount } = render(<TerminalTable look={look} columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={['1']} renderDetails={() => 'x'} onRowClick={() => {}} selectedKeys={[]} onSelectionChange={() => {}} />);
            fireEvent.keyDown(screen.getByRole('group'), { key: 'ArrowDown' });
            if (look) expect(rowEl('1').style.boxShadow).toContain('inset 0 0 0 1px');
            else expect(rowEl('1')).toHaveClass('ring-1');
            unmount();
        }
    });

    it('the chevron button carries the focus ring class: tux-focus in the studio look', () => {
        const { unmount } = render(<Open look="studio" />);
        expect(toggleOf('1')).toHaveClass('tux-focus');
        unmount();
        render(<Open />);
        expect(toggleOf('1').className).toContain('focus-visible:ring-1');
    });

    it('studio: the details row draws its bottom rule, except under the last row', () => {
        const Rows = ({ open }: { open: string[] }) => (
            <TerminalTable look="studio" columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={open} renderDetails={() => 'x'} onRowClick={() => {}} />
        );
        const { unmount } = render(<Rows open={['1', '3']} />);
        expect(detailsOf('1').style.borderBottom).toContain('--studio-rule');
        expect(detailsOf('3').style.borderBottom).toBe('');
        expect(rowEl('3').style.borderBottom).toBe(''); // the last row: the frame closes it
        unmount();
        render(<Rows open={['3']} />);
        expect(rowEl('2').style.borderBottom).toContain('--studio-rule');
    });

    it('studio: an open last row with no details still has no rule under it, and an open middle row one', () => {
        render(<TerminalTable look="studio" columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={['2', '3']} renderDetails={(r) => (r.id === '3' ? null : 'x')} onRowClick={() => {}} />);
        expect(rowEl('3').style.borderBottom).toBe('');
        expect(rowEl('3').style.background).toBe(''); // no details, so no block
    });

    it('terminal: an open checked row has one background class, the checked one', () => {
        const Rows = ({ selected }: { selected: string[] }) => (
            <TerminalTable columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={['1', '2']} renderDetails={() => 'x'} onRowClick={() => {}} selectedKeys={selected} onSelectionChange={() => {}} />
        );
        render(<Rows selected={['1']} />);
        const bg = (el: HTMLElement) => Array.from(el.classList).filter((c) => c.startsWith('bg-'));
        expect(bg(rowEl('1'))).toEqual(['bg-midnight-elevated']);
        expect(bg(detailsOf('1'))).toEqual(['bg-midnight-elevated']);
        expect(bg(rowEl('2'))).toHaveLength(1); // open, not checked: the open class alone
        expect(bg(rowEl('2'))).not.toContain('bg-midnight-elevated');
    });

    it('an unclickable table with renderDetails is not a tab stop', () => {
        render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} rowId={(r) => `row-${r.id}`} expandedKeys={['1']} renderDetails={() => 'x'} />);
        expect(rowEl('1')).not.toHaveAttribute('tabindex');
        expect(toggleOf('1')).toHaveAttribute('aria-expanded', 'true');
        expect(toggleOf('1')).toBeDisabled(); // nothing to call: no focus stop, the state still reads
    });

    it('back-compat: no renderDetails leaves the rows exactly as before', () => {
        const { container } = render(<TerminalTable columns={columns} rows={page1} rowKey={rowKey} expandedKeys={['1']} rowId={undefined} onRowClick={() => {}} />);
        const tr = container.querySelector('tbody tr')!;
        for (const a of ['tabindex', 'aria-expanded', 'aria-controls', 'id']) expect(tr).not.toHaveAttribute(a);
        expect(container.querySelectorAll('.tux-chevron')).toHaveLength(0);
        expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
        expect(container.querySelector('td')!.innerHTML).toBe('1');
    });
});

describe('TerminalTable: a tree (rowDepth, rowGroup, onGroupToggle)', () => {
    interface Seat { u: string; sponsor?: string }
    const seatCols: TerminalTableColumn<Seat>[] = [{ key: 'u', label: 'Username' }, { key: 'sponsor', label: 'Sponsor', render: (s) => s.sponsor || '—' }];
    const seats: Seat[] = [{ u: 'alice' }, { u: 'bot1', sponsor: 'alice' }, { u: 'bob' }];

    function Tree({ onRowClick = vi.fn(), look = 'studio' as const }: { onRowClick?: (s: Seat) => void; look?: 'studio' | 'terminal' }) {
        const [open, setOpen] = useState<Set<string>>(new Set());
        const [details, setDetails] = useState<Set<string>>(new Set());
        const shown = seats.filter((s) => !s.sponsor || open.has(s.sponsor));
        return (
            <TerminalTable
                look={look}
                columns={seatCols}
                rows={shown}
                rowKey={(s) => s.u}
                rowDepth={(s) => (s.sponsor ? 1 : 0)}
                rowGroup={(s) => (s.u === 'alice' ? { count: 1, open: open.has('alice'), noun: 'sponsored', label: '1 seat sponsored by alice' } : null)}
                onGroupToggle={(s) => setOpen((o) => { const n = new Set(o); if (n.has(s.u)) n.delete(s.u); else n.add(s.u); return n; })}
                onRowClick={(s) => { onRowClick(s); setDetails((d) => { const n = new Set(d); if (n.has(s.u)) n.delete(s.u); else n.add(s.u); return n; }); }}
                expandedKeys={details}
                renderDetails={(s) => <p>details of {s.u}</p>}
            />
        );
    }

    it('puts a count button in a parent row; it shows the group and never opens the details', () => {
        const onRowClick = vi.fn();
        render(<Tree onRowClick={onRowClick} />);
        expect(screen.queryByText('bot1')).toBeNull();
        const toggle = screen.getByRole('button', { name: '1 seat sponsored by alice' });
        expect(toggle).toHaveTextContent('1 sponsored');
        expect(toggle).toHaveAttribute('aria-expanded', 'false');

        fireEvent.click(toggle);
        expect(onRowClick).not.toHaveBeenCalled();
        expect(screen.queryByText('details of alice')).toBeNull();
        expect(screen.getByText('bot1')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: '1 seat sponsored by alice' })).toHaveAttribute('aria-expanded', 'true');
    });

    it('indents a child row and marks its depth; a top-level row has no mark', () => {
        render(<Tree />);
        fireEvent.click(screen.getByRole('button', { name: '1 seat sponsored by alice' }));
        const child = screen.getByText('bot1').closest('tr')!;
        expect(child).toHaveAttribute('data-depth', '1');
        expect(child.style.getPropertyValue('--tux-depth')).toBe('1');
        expect((child.querySelector('.tux-gcell') as HTMLElement).style.paddingLeft).toBe('20px');
        expect(screen.getByText('bob').closest('tr')).not.toHaveAttribute('data-depth');
        expect(screen.getByText('bob').closest('td')!.querySelector('.tux-gcell')).toBeNull();
    });

    it('keeps the details chevron in a grouped row, and a row click still opens the details', () => {
        render(<Tree />);
        fireEvent.click(screen.getByRole('button', { name: 'alice' }));
        expect(screen.getByText('details of alice')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'alice' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: '1 seat sponsored by alice' })).toHaveAttribute('aria-expanded', 'false');
    });

    it('marks each row with aria-level, and the open count button names the rows under it', () => {
        render(<Tree />);
        expect(screen.getByText('alice').closest('tr')).toHaveAttribute('aria-level', '1');
        const toggle = screen.getByRole('button', { name: '1 seat sponsored by alice' });
        expect(toggle).not.toHaveAttribute('aria-controls');
        fireEvent.click(toggle);
        const child = screen.getByText('bot1').closest('tr')!;
        expect(child).toHaveAttribute('aria-level', '2');
        expect(screen.getByRole('button', { name: '1 seat sponsored by alice' }).getAttribute('aria-controls')).toBe(child.id);
    });

    it('draws the tree in the terminal look too', () => {
        render(<Tree look="terminal" />);
        fireEvent.click(screen.getByRole('button', { name: '1 seat sponsored by alice' }));
        expect(screen.getByText('bot1').closest('tr')).toHaveAttribute('data-depth', '1');
    });

    it('shows no button for a count of 0', () => {
        render(<TerminalTable columns={seatCols} rows={seats} rowKey={(s) => s.u} rowGroup={() => ({ count: 0, open: true })} />);
        expect(screen.queryByRole('button')).toBeNull();
    });
});

describe('TerminalTable: a sort control for the stacked table (a phone)', () => {
    interface R { id: string; name: string; size: number }
    const cols: TerminalTableColumn<R>[] = [{ key: 'name', label: 'Name', sortable: true }, { key: 'size', label: 'Size', sortable: true }, { key: 'id', label: 'ID' }];
    const data: R[] = [{ id: '1', name: 'b', size: 2 }, { id: '2', name: 'a', size: 1 }];

    it('renders a select of the sortable columns and a direction button; both call onSortChange', () => {
        const onSortChange = vi.fn();
        const { container } = render(<TerminalTable look="studio" columns={cols} rows={data} rowKey={(r) => r.id} sort={{ key: 'name', direction: 'asc' }} onSortChange={onSortChange} />);
        const bar = container.querySelector('.tux-stack-sort') as HTMLElement;
        expect(bar).not.toBeNull();
        const select = bar.querySelector('select') as HTMLSelectElement;
        expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['Sort by name', 'Sort by size']);
        fireEvent.change(select, { target: { value: 'size' } });
        expect(onSortChange).toHaveBeenLastCalledWith({ key: 'size', direction: 'asc' });
        // the bar is display:none until the table is narrow, so query inside it
        fireEvent.click(within(bar).getByText('Ascending'));
        expect(onSortChange).toHaveBeenLastCalledWith({ key: 'name', direction: 'desc' });
    });

    it('is absent without onSortChange, without a sortable column, in the terminal look, and with stack off', () => {
        const none = (el: React.ReactElement) => { const { container, unmount } = render(el); const found = container.querySelector('.tux-stack-sort'); unmount(); return found; };
        expect(none(<TerminalTable look="studio" columns={cols} rows={data} />)).toBeNull();
        expect(none(<TerminalTable look="studio" columns={[{ key: 'id' }]} rows={data} onSortChange={() => {}} />)).toBeNull();
        expect(none(<TerminalTable columns={cols} rows={data} onSortChange={() => {}} />)).toBeNull();
        expect(none(<TerminalTable look="studio" stack={false} columns={cols} rows={data} onSortChange={() => {}} />)).toBeNull();
    });
});

describe('TerminalTable: aria-controls below the first level', () => {
    interface N { k: string; d: number }
    const rows: N[] = [{ k: 'a', d: 0 }, { k: 'b', d: 1 }, { k: 'c', d: 2 }, { k: 'd', d: 2 }, { k: 'e', d: 1 }, { k: 'f', d: 0 }];
    it('a nested open group names only the rows directly under it', () => {
        render(
            <TerminalTable look="studio" columns={[{ key: 'k', label: 'K' }]} rows={rows} rowKey={(r) => r.k}
                rowDepth={(r) => r.d}
                rowGroup={(r) => (r.k === 'a' ? { count: 2, open: true, label: 'a group' } : r.k === 'b' ? { count: 2, open: true, label: 'b group' } : null)} />,
        );
        const id = (k: string) => screen.getByText(k).closest('tr')!.id;
        expect(screen.getByRole('button', { name: 'a group' }).getAttribute('aria-controls')).toBe(`${id('b')} ${id('e')}`);
        expect(screen.getByRole('button', { name: 'b group' }).getAttribute('aria-controls')).toBe(`${id('c')} ${id('d')}`);
        expect(screen.getByText('c').closest('tr')).toHaveAttribute('aria-level', '3');
    });
});
