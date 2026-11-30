import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TerminalSelect } from './TerminalSelect';

describe('TerminalSelect', () => {
    it('draws plain and labelled options as before', () => {
        render(<TerminalSelect value="a" options={['a', { value: 'b', label: 'Bee' }]} />);
        expect(screen.getByRole('option', { name: 'a' })).not.toBeDisabled();
        expect(screen.getByRole('option', { name: 'Bee' })).not.toBeDisabled();
    });

    it('shows a disabled option with its hint after the label', () => {
        render(
            <TerminalSelect
                value="none"
                options={[
                    { value: 'none', label: 'None' },
                    { value: 'manage', label: 'Manage', disabled: true, hint: 'coming: needs a server change' },
                ]}
            />,
        );
        const manage = screen.getByRole('option', { name: 'Manage — coming: needs a server change' });
        expect(manage).toBeDisabled();
        expect(screen.getByRole('option', { name: 'None' })).not.toBeDisabled();
    });
});
