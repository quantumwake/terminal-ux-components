import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ListGroup } from './ListGroup';
import { ListRow, ListRows } from './ListRow';

// Harness: the caller owns both states, the row's details and its group.
function Harness({ count = 2, onRow = vi.fn() }: { count?: number; onRow?: () => void }) {
    const [open, setOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    return (
        <ListRows label="Members">
            <ListGroup
                row={{ title: 'alice', expanded, onClick: () => { onRow(); setExpanded((x) => !x); }, details: <p>alice details</p>, trailing: <span>extra</span> }}
                count={count}
                open={open}
                onToggle={() => setOpen((x) => !x)}
                noun="sponsored"
                toggleLabel={`${count} seats sponsored by alice`}
                label="Sponsored by alice"
            >
                <ListRow title="bot1" />
                <ListRow title="bot2" />
            </ListGroup>
        </ListRows>
    );
}

describe('ListGroup', () => {
    it('shows the count on a button, and the group only while open', () => {
        render(<Harness />);
        const toggle = screen.getByRole('button', { name: '2 seats sponsored by alice' });
        expect(toggle).toHaveTextContent('2 sponsored');
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(toggle).not.toHaveAttribute('aria-controls');
        expect(screen.queryByRole('list', { name: 'Sponsored by alice' })).toBeNull();

        fireEvent.click(toggle);
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        const group = screen.getByRole('list', { name: 'Sponsored by alice' });
        expect(toggle.getAttribute('aria-controls')).toBe(group.parentElement!.id);
        expect(within(group).getAllByRole('listitem')).toHaveLength(2);
        expect(within(group).getByText('bot1')).toBeInTheDocument();

        fireEvent.click(toggle);
        expect(screen.queryByRole('list', { name: 'Sponsored by alice' })).toBeNull();
    });

    it('keeps the row and its group separate: the count button never opens the details, the row never opens the group', () => {
        const onRow = vi.fn();
        render(<Harness onRow={onRow} />);
        fireEvent.click(screen.getByRole('button', { name: '2 seats sponsored by alice' }));
        expect(onRow).not.toHaveBeenCalled();
        expect(screen.queryByText('alice details')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'alice' }));
        expect(onRow).toHaveBeenCalledTimes(1);
        expect(screen.getByText('alice details')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: '2 seats sponsored by alice' })).toHaveAttribute('aria-expanded', 'true');
    });

    it('keeps the row\'s own trailing controls after the count button', () => {
        render(<Harness />);
        const toggle = screen.getByRole('button', { name: '2 seats sponsored by alice' });
        const extra = screen.getByText('extra');
        expect(toggle.compareDocumentPosition(extra) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('shows no button and no group for a count of 0, even when open', () => {
        render(
            <ListGroup row={{ title: 'bob' }} count={0} open onToggle={() => {}} label="Sponsored by bob">
                <ListRow title="never" />
            </ListGroup>,
        );
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.queryByText('never')).toBeNull();
    });
});
