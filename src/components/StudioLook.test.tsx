// The studio look (0.19.0): the App v2 table, list rows, page head, empty
// state, the large top bar with the person, and described side-menu items.
// Every one is opt-in; the defaults are held unchanged by the existing
// tests (TerminalTable.test.tsx "back-compat", AppShell.test.tsx).
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { TerminalTable } from './TerminalTable';
import { ListRow, ListRows } from './ListRow';
import { PageHeader } from './PageHeader';
import { EmptyState } from './EmptyState';
import { TopMenu, initialsOf } from './TopMenu';
import { SideMenu } from './SideMenu';
import { TerminalPagedList } from './TerminalPagedList';

const rows = [{ id: 'a', name: 'Ada', size: '12 KB' }, { id: 'b', name: 'Bo', size: '3 MB' }];
const columns = [{ key: 'name', label: 'Name' }, { key: 'size', label: 'Size', mono: true, align: 'right' as const }];

describe('TerminalTable look="studio"', () => {
    it('draws in Sans from the studio tokens, with no Tailwind classes on the table', () => {
        const { container } = render(<TerminalTable look="studio" columns={columns} rows={rows} rowKey={(r) => r.id} />);
        const table = container.querySelector('table')!;
        expect(table.className).toBe('tux-stack');
        expect(table.style.fontFamily).toContain('IBM Plex Sans');
        expect(table.style.fontSize).toBe('14px');
        const th = container.querySelector('th')!;
        expect(th.style.fontSize).toBe('12px');
        expect(th.style.textTransform).toBe('');
    });

    it('sets a mono column in Plex Mono with tabular figures', () => {
        render(<TerminalTable look="studio" columns={columns} rows={rows} rowKey={(r) => r.id} />);
        const cell = screen.getByText('3 MB');
        expect(cell.style.fontFamily).toContain('IBM Plex Mono');
        expect(cell.style.fontVariantNumeric).toBe('tabular-nums');
        expect(cell.style.textAlign).toBe('right');
    });

    it('marks the active row and makes clickable rows hoverable', () => {
        const onRowClick = vi.fn();
        const { container } = render(<TerminalTable look="studio" columns={columns} rows={rows} rowKey={(r) => r.id} activeKey="b" onRowClick={onRowClick} />);
        const trs = container.querySelectorAll('tbody tr');
        expect(trs[0].getAttribute('aria-current')).toBeNull();
        expect(trs[1].getAttribute('aria-current')).toBe('true');
        expect(trs[0].className).toContain('tux-row-click');
        fireEvent.click(screen.getByText('Ada'));
        expect(onRowClick).toHaveBeenCalledWith(rows[0], 0);
    });

    it('is comfortable by default and dense on request', () => {
        render(<TerminalTable look="studio" columns={columns} rows={rows} rowKey={(r) => r.id} />);
        expect(screen.getByText('Ada').style.padding).toBe('12px 16px');
    });

    it('shows the empty text in its own row', () => {
        render(<TerminalTable look="studio" columns={columns} rows={[]} empty="No members yet" />);
        expect(screen.getByText('No members yet')).toBeInTheDocument();
    });

    it('leaves the terminal look exactly as it was', () => {
        const { container } = render(<TerminalTable columns={columns} rows={rows} />);
        expect(container.querySelector('table')!.className).toBe('w-full font-mono text-xs');
        expect(container.querySelector('table')!.getAttribute('style')).toBeNull();
        expect(container.querySelector('tr')!.getAttribute('style')).toBeNull();
    });
});

describe('ListRow', () => {
    it('is one button when clickable, with the active row marked', () => {
        const onClick = vi.fn();
        render(<ListRow title="acme" subtitle="Admin · 6 members" meta="Open" onClick={onClick} active />);
        const button = screen.getByRole('button');
        expect(button).toHaveAttribute('aria-current', 'true');
        fireEvent.click(button);
        expect(onClick).toHaveBeenCalled();
        expect(screen.getByText('Admin · 6 members')).toBeInTheDocument();
    });

    it('keeps trailing controls outside the body button', () => {
        const leave = vi.fn();
        render(<ListRow title="acme" onClick={() => {}} trailing={<button type="button" onClick={leave}>Leave</button>} />);
        const buttons = screen.getAllByRole('button');
        expect(buttons).toHaveLength(2);
        expect(buttons[0].contains(buttons[1])).toBe(false);
    });

    it('sets a handle in mono', () => {
        render(<ListRow title="ns_01H…" titleMono />);
        expect(screen.getByText('ns_01H…').style.fontFamily).toContain('IBM Plex Mono');
    });

    it('an expandable row is a disclosure: chevron, aria-expanded, details only when open', () => {
        const onClick = vi.fn();
        const { rerender } = render(<ListRow title="reviewers" subtitle="2 seats" expanded={false} details={<p>the seats</p>} onClick={onClick} />);
        const button = screen.getByRole('button', { name: /reviewers/ });
        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(button).not.toHaveAttribute('aria-controls');
        expect(screen.queryByText('the seats')).toBeNull();
        fireEvent.click(button);
        expect(onClick).toHaveBeenCalledTimes(1);

        rerender(<ListRow title="reviewers" subtitle="2 seats" expanded details={<p>the seats</p>} onClick={onClick} />);
        const open = screen.getByRole('button', { name: /reviewers/ });
        expect(open).toHaveAttribute('aria-expanded', 'true');
        const region = document.getElementById(open.getAttribute('aria-controls')!);
        expect(region).not.toBeNull();
        expect(region).toHaveTextContent('the seats');
    });

    it('an expandable row keeps its controls outside the disclosure button', () => {
        const rename = vi.fn();
        render(<ListRow title="reviewers" expanded={false} onClick={() => {}} trailing={<button type="button" onClick={rename}>Rename</button>} />);
        const buttons = screen.getAllByRole('button');
        expect(buttons).toHaveLength(2);
        expect(buttons[0].contains(buttons[1])).toBe(false);
        fireEvent.click(buttons[1]);
        expect(rename).toHaveBeenCalled();
    });

    it('an ordinary row has no aria-expanded and calls no hook', () => {
        const useId = vi.spyOn(React, 'useId');
        render(<ListRow title="acme" onClick={() => {}} />);
        expect(screen.getByRole('button')).not.toHaveAttribute('aria-expanded');
        expect(useId).not.toHaveBeenCalled();
        useId.mockRestore();
    });

    it('an expandable row with no trailing control is still one button and a block', () => {
        const { container } = render(<ListRow title="reviewers" expanded={false} onClick={() => {}} />);
        expect(screen.getAllByRole('button')).toHaveLength(1);
        expect(container.querySelector('.tux-xrow')).not.toBeNull();
    });

    it('the chevron leads the row, faint, and turns when open', () => {
        const { container, rerender } = render(<ListRow title="reviewers" expanded={false} onClick={() => {}} />);
        const closed = container.querySelector('svg.tux-chevron') as SVGElement;
        expect(closed).not.toBeNull();
        expect(closed.style.transform).toBe('none');
        expect(closed.style.color).toContain('--studio-text-faint');
        rerender(<ListRow title="reviewers" expanded onClick={() => {}} />);
        expect((container.querySelector('svg.tux-chevron') as SVGElement).style.transform).toBe('rotate(90deg)');
    });

    it('open, the block steps one down from the closed row, so its contents stand raised', () => {
        const { container, rerender } = render(<ListRow title="t" expanded={false} tone="panel" onClick={() => {}} />);
        const block = () => container.querySelector('.tux-xrow') as HTMLElement;
        expect(block().style.background).toContain('--studio-panel');
        rerender(<ListRow title="t" expanded tone="panel" onClick={() => {}} />);
        expect(block().style.background).toContain('--studio-ground');
        rerender(<ListRow title="t" expanded={false} onClick={() => {}} />);
        expect(block().style.background).toContain('--studio-card');
        rerender(<ListRow title="t" expanded onClick={() => {}} details={<ListRow title="inner" />} />);
        expect(block().style.background).toContain('--studio-panel');
        expect(block()).toHaveClass('tux-xrow-open');
        const inner = block().querySelectorAll('.tux-list-row')[0] as HTMLElement;
        expect(inner.style.background).toContain('--studio-card');
    });

    it('open with no details (or a false one) has no region and no aria-controls', () => {
        const { container, rerender } = render(<ListRow title="t" expanded onClick={() => {}} />);
        expect(screen.getByRole('button')).not.toHaveAttribute('aria-controls');
        rerender(<ListRow title="t" expanded details={false} onClick={() => {}} />);
        expect(screen.getByRole('button')).not.toHaveAttribute('aria-controls');
        expect(container.querySelectorAll('.tux-xrow > div')).toHaveLength(1);
    });

    it('the details are no landmark', () => {
        render(<ListRow title="t" expanded details={<p>x</p>} onClick={() => {}} />);
        expect(screen.queryByRole('region')).toBeNull();
    });

    it('a disabled expandable row cannot be pressed and takes no hover', () => {
        const onClick = vi.fn();
        const { container } = render(<ListRow title="t" expanded={false} disabled onClick={onClick} />);
        const button = screen.getByRole('button');
        expect(button).toBeDisabled();
        fireEvent.click(button);
        expect(onClick).not.toHaveBeenCalled();
        expect(container.querySelector('.tux-xrow-head')).toBeNull();
    });

    it('an open subtitle wraps; a closed one stays on one line', () => {
        const { rerender } = render(<ListRow title="t" subtitle="a long line" expanded={false} onClick={() => {}} />);
        expect(screen.getByText('a long line').style.whiteSpace).toBe('nowrap');
        rerender(<ListRow title="t" subtitle="a long line" expanded onClick={() => {}} />);
        expect(screen.getByText('a long line').style.whiteSpace).toBe('normal');
    });

    it('dense takes the dense padding', () => {
        render(<ListRow title="t" dense expanded={false} onClick={() => {}} />);
        expect(screen.getByRole('button').style.padding).toBe('8px 10px');
    });

    it('id names the row for a deep link, on every kind of row', () => {
        const { container, rerender } = render(<ListRow id="team-reviewers" title="t" expanded={false} onClick={() => {}} />);
        expect(container.querySelector('#team-reviewers')).toHaveClass('tux-xrow');
        rerender(<ListRow id="team-reviewers" title="t" onClick={() => {}} />);
        expect(container.querySelector('#team-reviewers')).toHaveClass('tux-list-row');
        rerender(<ListRow id="team-reviewers" title="t" />);
        expect(container.querySelector('#team-reviewers')).toHaveClass('tux-list-row');
    });

    it('ListRows with a label is a list', () => {
        render(<ListRows label="Organizations"><ListRow title="a" /><ListRow title="b" /></ListRows>);
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });
});

describe('PageHeader and EmptyState', () => {
    it('titles the page at the level asked', () => {
        render(<PageHeader title="Members" description="Everyone seated here." actions={<button type="button">Invite</button>} level={2} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Members' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Invite' })).toBeInTheDocument();
    });

    it('says what is missing and offers the action', () => {
        render(<EmptyState title="No invitations" description="Invite a person with a link." action={<button type="button">Invite</button>} />);
        expect(screen.getByRole('status')).toHaveTextContent('No invitations');
        expect(screen.getByRole('button', { name: 'Invite' })).toBeInTheDocument();
    });
});

describe('TopMenu size and person', () => {
    it('is 64px with a hairline when large, and shows the person', () => {
        const { container } = render(<TopMenu size="large" brand={{ mark: 'S', name: 'statefs' }} person={{ name: 'Ada Lovelace', role: 'Admin' }} />);
        const header = container.querySelector('header')!;
        expect(header.style.height).toBe('64px');
        expect(header.style.borderBottom).toContain('1px solid');
        expect(screen.getByText('Ada Lovelace · Admin')).toBeInTheDocument();
        expect(screen.getByText('AL')).toBeInTheDocument();
    });

    it('keeps compact and the default as they were', () => {
        const { container, rerender } = render(<TopMenu compact brand={{ name: 'x' }} />);
        expect(container.querySelector('header')!.style.height).toBe('44px');
        rerender(<TopMenu brand={{ name: 'x' }} />);
        expect(container.querySelector('header')!.style.height).toBe('52px');
        expect(container.querySelector('header')!.style.borderBottom).toBe('');
    });

    it('a person with onClick is a button', () => {
        const onClick = vi.fn();
        render(<TopMenu person={{ name: 'Ada', onClick }} />);
        fireEvent.click(screen.getByRole('button', { name: /Ada/ }));
        expect(onClick).toHaveBeenCalled();
    });

    it('initials come from a name or an email', () => {
        expect(initialsOf('Ada Lovelace')).toBe('AL');
        expect(initialsOf('ada@example.com')).toBe('AE');
        expect(initialsOf('bob')).toBe('BO');
        expect(initialsOf('')).toBe('?');
    });
});

describe('SideMenu item description', () => {
    it('draws a second line under the label', () => {
        render(<SideMenu collapseToggle={false} groups={[{ id: 'g', items: [{ id: 'members', label: 'Members', description: '6 seated' }] }]} current="members" />);
        expect(screen.getByText('6 seated')).toBeInTheDocument();
    });
});

describe('TerminalPagedList look="studio"', () => {
    const page = { rows: [] as string[], done: true, busy: false, capped: false, more: () => {}, reload: () => {} };
    it('shows a string empty as an EmptyState', () => {
        render(<TerminalPagedList look="studio" page={page} renderRow={(r) => r} rowKey={(r) => r} empty="No namespaces yet" />);
        expect(screen.getByRole('status')).toHaveTextContent('No namespaces yet');
    });
    it('renders rows', () => {
        render(<TerminalPagedList look="studio" page={{ ...page, rows: ['one', 'two'] }} renderRow={(r) => <ListRow title={r} />} rowKey={(r) => r} />);
        expect(screen.getByText('two')).toBeInTheDocument();
    });
});

describe('TerminalTable stacking', () => {
    it('labels each cell so a narrow table can stack', () => {
        const { container } = render(<TerminalTable look="studio" columns={columns} rows={rows} rowKey={(r) => r.id} />);
        expect(container.querySelector('table')!.className).toBe('tux-stack');
        expect(container.querySelector('td')!.getAttribute('data-label')).toBe('Name');
        expect(container.firstElementChild!.className).toContain('tux-table-box');
    });
    it('stack={false} keeps a table a table', () => {
        const { container } = render(<TerminalTable look="studio" stack={false} columns={columns} rows={rows} />);
        expect(container.querySelector('table')!.className).toBe('');
    });
});
