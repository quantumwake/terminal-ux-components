import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { TerminalToggle } from './TerminalToggle';

describe('TerminalToggle', () => {
    it('names the switch by its label and flips on a click of the switch or the label', () => {
        const onChange = vi.fn();
        render(<TerminalToggle label="read" checked={false} onChange={onChange} />);
        const sw = screen.getByRole('switch', { name: 'read' });
        expect(sw).toHaveAttribute('aria-checked', 'false');
        expect(sw).toHaveAttribute('type', 'button');

        fireEvent.click(sw);
        expect(onChange).toHaveBeenLastCalledWith(true);
        fireEvent.click(screen.getByText('read'));
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    it('puts the description under the label and describes the switch with it', () => {
        render(<TerminalToggle label="read" description="list · scan · query" checked onChange={() => {}} />);
        const sw = screen.getByRole('switch', { name: 'read' });
        expect(sw).toHaveAccessibleDescription('list · scan · query');
        // The label and the description share one column; the switch is outside it.
        const column = screen.getByText('read').parentElement as HTMLElement;
        expect(column).toContainElement(screen.getByText('list · scan · query'));
        expect(column).not.toContainElement(sw);
        // With a description the row aligns to the top, so the switch stays level with the label.
        expect(column.parentElement).toHaveClass('items-start');
    });

    it('without a description centres the switch on the label, as before', () => {
        render(<TerminalToggle label="admin" onChange={() => {}} />);
        expect(screen.getByText('admin').parentElement?.parentElement).toHaveClass('items-center');
        expect(screen.getByRole('switch')).not.toHaveAttribute('aria-describedby');
    });

    it('does not flip when disabled, from the switch or the label', () => {
        const onChange = vi.fn();
        render(<TerminalToggle label="read" disabled onChange={onChange} />);
        fireEvent.click(screen.getByRole('switch'));
        fireEvent.click(screen.getByText('read'));
        expect(onChange).not.toHaveBeenCalled();
    });

    it('takes aria-label when there is no visible label', () => {
        render(<TerminalToggle aria-label="organization admin" onChange={() => {}} />);
        expect(screen.getByRole('switch', { name: 'organization admin' })).toBeInTheDocument();
    });
});
