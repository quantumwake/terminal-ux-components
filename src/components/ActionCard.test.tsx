import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ActionCard } from './ActionCard';
import { PanelGrid } from './ContentPanel';

describe('ActionCard', () => {
    it('is one button, named by its title, with nothing pressable inside it', () => {
        const onClick = vi.fn();
        render(
            <PanelGrid>
                <ActionCard title="Create an organization" description="You become its admin." action="Create" onClick={onClick} />
            </PanelGrid>,
        );
        const card = screen.getByRole('button', { name: /Create an organization/ });
        expect(screen.getAllByRole('button')).toHaveLength(1);
        expect(card).toHaveClass('tux-span');
        fireEvent.click(card);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('spans six columns by default and takes a span', () => {
        render(
            <PanelGrid>
                <ActionCard title="a" />
                <ActionCard title="b" span={4} />
            </PanelGrid>,
        );
        const [a, b] = screen.getAllByRole('button');
        expect(a.style.getPropertyValue('--tux-span')).toBe('6');
        expect(b.style.getPropertyValue('--tux-span')).toBe('4');
    });

    it('when disabled is not pressed', () => {
        const onClick = vi.fn();
        render(<ActionCard title="Create" disabled onClick={onClick} />);
        fireEvent.click(screen.getByRole('button', { name: 'Create' }));
        expect(onClick).not.toHaveBeenCalled();
    });

    it('takes an accessible name when the title is not enough', () => {
        render(<ActionCard title="Acme" meta="admin" ariaLabel="Open Acme" />);
        expect(screen.getByRole('button', { name: 'Open Acme' })).toBeInTheDocument();
    });
});
