import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { studio } from '../theme/studio';
import { StatTile } from './StatTile';
import { PanelGrid } from './ContentPanel';

describe('StatTile', () => {
    it('draws the label, a 24/600 mono value, the unit and a change written out', () => {
        render(
            <PanelGrid>
                <StatTile label="Writes / s" value="1,284" unit="ops" delta={{ value: '+6%', direction: 'up', tone: 'success', period: 'on the hour' }} note="steady" span={4} />
            </PanelGrid>,
        );
        const value = screen.getByText('1,284');
        expect(value).toHaveInlineStyle({ fontFamily: studio.mono, fontSize: '24px', fontWeight: '600' });
        expect(screen.getByText('ops')).toBeInTheDocument();
        const delta = document.querySelector('[data-stat-delta]') as HTMLElement;
        expect(delta).toHaveTextContent('+6%on the hour(up)');
        // The arrow takes the tone; the words stay in text colours.
        expect(delta.firstElementChild).toHaveInlineStyle({ color: studio.success });
        expect(delta).toHaveInlineStyle({ color: studio.textMuted });
        const tile = value.closest('.tux-span') as HTMLElement;
        expect(tile.style.getPropertyValue('--tux-span')).toBe('4');
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('is one button named by label and value when it has onClick', () => {
        const onClick = vi.fn();
        render(<StatTile label="Alerts" value="1" onClick={onClick} />);
        fireEvent.click(screen.getByRole('button', { name: 'Alerts: 1' }));
        expect(onClick).toHaveBeenCalled();
    });
});
