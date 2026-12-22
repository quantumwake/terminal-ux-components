import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { OrganizationSwitcher } from './OrganizationSwitcher';
import { TopMenu } from './TopMenu';
import { axeViolations } from './axe.test-helper';

const ORGS = [
    { id: 'o1', label: 'Alethic Research', hint: 'Admin' },
    { id: 'o2', label: 'Quantum Wake', hint: 'Member' },
    { id: 'o3', label: 'Straata', hint: 'Member' },
];

describe('OrganizationSwitcher', () => {
    it('stands alone: the chip names the organization, the menu ticks it, a choice reports the id', () => {
        const onChoose = vi.fn();
        render(<OrganizationSwitcher current="o1" organizations={ORGS} onChoose={onChoose} />);
        const chip = screen.getByRole('button', { name: 'Organization: Alethic Research' });
        fireEvent.click(chip);
        const menu = screen.getByRole('menu', { name: 'Organizations' });
        expect(within(menu).getByRole('menuitemradio', { name: /Alethic Research/ })).toHaveAttribute('aria-checked', 'true');
        expect(document.activeElement).toBe(within(menu).getByRole('menuitemradio', { name: /Alethic Research/ }));
        fireEvent.keyDown(document, { key: 'ArrowDown' });
        expect(document.activeElement).toBe(within(menu).getByRole('menuitemradio', { name: /Quantum Wake/ }));
        fireEvent.click(document.activeElement!);
        expect(onChoose).toHaveBeenCalledWith('o2');
        expect(screen.queryByRole('menu')).toBeNull();
        expect(document.activeElement).toBe(chip);
    });

    it('pending: says it is switching, is busy, and does not open', () => {
        render(<OrganizationSwitcher current="o2" organizations={ORGS} pending />);
        const chip = screen.getByRole('button', { name: 'Organization: Quantum Wake, switching' });
        expect(chip).toHaveAttribute('aria-busy', 'true');
        expect(chip).toHaveTextContent('Switching…');
        fireEvent.click(chip);
        expect(screen.queryByRole('menu')).toBeNull();
    });

    it('a switch that starts closes an open menu', () => {
        const { rerender } = render(<OrganizationSwitcher current="o1" organizations={ORGS} />);
        fireEvent.click(screen.getByRole('button', { name: /Organization/ }));
        expect(screen.getByRole('menu')).toBeInTheDocument();
        rerender(<OrganizationSwitcher current="o1" organizations={ORGS} pending />);
        expect(screen.queryByRole('menu')).toBeNull();
    });

    it('filterAt: a find field first, every word matches label or role, Down goes into the list, Escape closes', () => {
        const onChoose = vi.fn();
        render(<OrganizationSwitcher current="o1" organizations={ORGS} onChoose={onChoose} filterAt={3} />);
        const chip = screen.getByRole('button', { name: /Organization/ });
        fireEvent.click(chip);
        const find = screen.getByRole('searchbox', { name: 'Find an organization' });
        expect(document.activeElement).toBe(find);
        fireEvent.change(find, { target: { value: 'member st' } });
        const menu = screen.getByRole('menu', { name: 'Organizations' });
        expect(within(menu).getAllByRole('menuitemradio').map((i) => i.textContent)).toEqual(['StraataMember']);
        fireEvent.keyDown(document, { key: 'ArrowDown' });
        expect(document.activeElement).toBe(within(menu).getByRole('menuitemradio'));
        fireEvent.keyDown(document, { key: 'ArrowUp' });
        expect(document.activeElement).toBe(find);
        fireEvent.change(find, { target: { value: 'nothing' } });
        expect(screen.getByRole('status')).toHaveTextContent('No organization matches.');
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(screen.queryByRole('menu')).toBeNull();
        expect(document.activeElement).toBe(chip);
        // The query does not stay for the next time.
        fireEvent.click(chip);
        expect(screen.getByRole('searchbox')).toHaveValue('');
    });

    it('under filterAt the menu is as before: no find field', () => {
        render(<OrganizationSwitcher current="o1" organizations={ORGS} filterAt={10} />);
        fireEvent.click(screen.getByRole('button', { name: /Organization/ }));
        expect(screen.queryByRole('searchbox')).toBeNull();
    });

    it('TopMenu passes pending and filterAt through', () => {
        const { rerender } = render(<TopMenu organization="o1" organizations={ORGS} organizationFilterAt={2} />);
        fireEvent.click(screen.getByRole('button', { name: 'Organization: Alethic Research' }));
        expect(screen.getByRole('searchbox', { name: 'Find an organization' })).toBeInTheDocument();
        rerender(<TopMenu organization="o1" organizations={ORGS} organizationPending />);
        expect(screen.getByRole('button', { name: 'Organization: Alethic Research, switching' })).toBeInTheDocument();
    });

    it('has no axe violations, closed and open with the find field', async () => {
        const { container } = render(<OrganizationSwitcher current="o1" organizations={ORGS} filterAt={2} action={{ label: 'New organization', onClick: () => {} }} />);
        expect(await axeViolations(container)).toEqual([]);
        fireEvent.click(screen.getByRole('button', { name: /Organization/ }));
        expect(await axeViolations(container)).toEqual([]);
    });

    it('refuses a switch to the organization in use, and a second switch while one is pending', () => {
        const onChoose = vi.fn();
        const { rerender } = render(<OrganizationSwitcher current="o1" organizations={ORGS} onChoose={onChoose} />);
        fireEvent.click(screen.getByRole('button', { name: /Organization/ }));
        fireEvent.click(screen.getByRole('menuitemradio', { name: /Alethic Research/ }));
        expect(onChoose).not.toHaveBeenCalled();
        rerender(<OrganizationSwitcher current="o1" organizations={ORGS} onChoose={onChoose} pending />);
        fireEvent.click(screen.getByRole('button', { name: /switching/ }));
        expect(screen.queryByRole('menuitemradio')).toBeNull();
        expect(onChoose).not.toHaveBeenCalled();
    });

    it('shows an unknown current organization by its name, not an empty chip', () => {
        render(<OrganizationSwitcher current="gone" organizations={ORGS} />);
        expect(screen.getByRole('button', { name: 'Organization: gone' })).toBeInTheDocument();
    });
});
