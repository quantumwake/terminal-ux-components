import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TerminalDialogConfirmation } from './TerminalDialogConfirmation';

const show = (props = {}) => {
    const f = { onClose: vi.fn(), onCancel: vi.fn(), onAccept: vi.fn() };
    render(<TerminalDialogConfirmation isOpen title="Take coder out of the team" content="It loses 3 namespaces." {...f} {...props} />);
    return f;
};
const button = (name: string) => screen.getByRole('button', { name });

describe('TerminalDialogConfirmation', () => {
    it('with no words given it is as before: Discard and Confirm, with their icons', () => {
        const f = show();
        expect(button('Discard').querySelector('svg')).not.toBeNull();
        expect(button('Confirm').querySelector('svg')).not.toBeNull();
        expect(button('Confirm').dataset.variant).toBe('secondary');
        fireEvent.click(button('Confirm'));
        expect(f.onAccept).toHaveBeenCalledTimes(1);
        expect(f.onCancel).not.toHaveBeenCalled();
        expect(f.onClose).toHaveBeenCalledTimes(1);
    });

    it('says the action, and Cancel beside it, with no icons', () => {
        const f = show({ acceptLabel: 'Take out of the team', acceptVariant: 'danger' });
        const go = button('Take out of the team');
        expect(go.dataset.variant).toBe('danger');
        expect(go.querySelector('svg')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Discard' })).toBeNull();
        fireEvent.click(button('Cancel'));
        expect(f.onCancel).toHaveBeenCalledTimes(1);
        expect(f.onAccept).not.toHaveBeenCalled();
        fireEvent.click(go);
        expect(f.onAccept).toHaveBeenCalledTimes(1);
    });

    it('takes other words for the way out', () => {
        show({ acceptLabel: 'Delete the draft', cancelLabel: 'Keep it' });
        expect(button('Keep it')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
    });
});
