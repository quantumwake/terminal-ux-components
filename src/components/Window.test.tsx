import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Window, WindowManager, clampRect, fitRect, openingRect, resizeRect } from './Window';

const z = (name: string) => Number(screen.getByRole('dialog', { name }).style.zIndex);

describe('WindowManager', () => {
    it('stacks windows in the order they open, and raises the one touched', () => {
        render(
            <WindowManager>
                <Window id="a" title="Alpha">a</Window>
                <Window id="b" title="Beta">b</Window>
            </WindowManager>,
        );
        expect(z('Beta')).toBeGreaterThan(z('Alpha'));
        expect(screen.getByRole('dialog', { name: 'Beta' })).toHaveAttribute('data-active');
        fireEvent.pointerDown(screen.getByText('a'));
        expect(z('Alpha')).toBeGreaterThan(z('Beta'));
        expect(screen.getByRole('dialog', { name: 'Alpha' })).toHaveAttribute('data-active');
        expect(screen.getByRole('dialog', { name: 'Beta' })).not.toHaveAttribute('data-active');
    });

    it('minimizes to the dock, keeps the window mounted, and restores it on top', () => {
        render(
            <WindowManager>
                <Window id="a" title="Alpha">
                    <input aria-label="draft" defaultValue="" />
                </Window>
                <Window id="b" title="Beta">b</Window>
            </WindowManager>,
        );
        fireEvent.change(screen.getByLabelText('draft'), { target: { value: 'kept' } });
        fireEvent.click(screen.getByRole('button', { name: 'Minimize Alpha' }));
        expect(screen.queryByRole('dialog', { name: 'Alpha' })).toBeNull();
        const dock = screen.getByRole('toolbar', { name: 'Minimized windows' });
        fireEvent.click(screen.getByRole('button', { name: 'Restore Alpha' }));
        expect(dock).not.toBeInTheDocument();
        expect(screen.getByLabelText('draft')).toHaveValue('kept');
        expect(z('Alpha')).toBeGreaterThan(z('Beta'));
    });
});

describe('Window', () => {
    it('maximizes to fill the manager and restores', () => {
        render(
            <WindowManager>
                <Window id="a" title="Alpha" defaultRect={{ x: 10, y: 20, width: 300, height: 200 }}>a</Window>
            </WindowManager>,
        );
        const win = screen.getByRole('dialog', { name: 'Alpha' });
        expect(win).toHaveStyle({ left: '10px', top: '20px', width: '300px' });
        fireEvent.click(screen.getByRole('button', { name: 'Maximize Alpha' }));
        expect(win).toHaveStyle({ left: '0px', top: '0px', width: '100%', height: '100%' });
        fireEvent.click(screen.getByRole('button', { name: 'Restore Alpha' }));
        expect(win).toHaveStyle({ left: '10px', width: '300px' });
    });

    it('closes on Escape and from its button, only when it has onClose', () => {
        function Host() {
            const [open, setOpen] = useState(true);
            return <WindowManager>{open ? <Window id="a" title="Alpha" onClose={() => setOpen(false)}><button type="button">inside</button></Window> : null}</WindowManager>;
        }
        render(<Host />);
        fireEvent.keyDown(screen.getByRole('button', { name: 'inside' }), { key: 'Escape' });
        expect(screen.queryByRole('dialog', { name: 'Alpha' })).toBeNull();

        render(<Window id="b" title="Beta">b</Window>);
        fireEvent.keyDown(screen.getByRole('dialog', { name: 'Beta' }), { key: 'Escape' });
        expect(screen.getByRole('dialog', { name: 'Beta' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Close Beta' })).toBeNull();
    });

    it('moves with Alt+Arrow and resizes with Alt+Shift+Arrow, reporting the rect', () => {
        const onRectChange = vi.fn();
        render(<Window id="a" title="Alpha" defaultRect={{ x: 100, y: 100, width: 300, height: 200 }} onRectChange={onRectChange}>a</Window>);
        const win = screen.getByRole('dialog', { name: 'Alpha' });
        fireEvent.keyDown(win, { key: 'ArrowRight', altKey: true });
        expect(onRectChange).toHaveBeenLastCalledWith({ x: 116, y: 100, width: 300, height: 200 });
        fireEvent.keyDown(win, { key: 'ArrowDown', altKey: true, shiftKey: true });
        expect(onRectChange).toHaveBeenLastCalledWith({ x: 116, y: 100, width: 300, height: 216 });
        expect(win).toHaveStyle({ left: '116px', height: '216px' });
        fireEvent.keyDown(win, { key: 'ArrowDown' });
        expect(onRectChange).toHaveBeenCalledTimes(2);
    });

    it('folds to its title bar when minimized outside a manager', () => {
        render(<Window id="a" title="Alpha">body text</Window>);
        fireEvent.click(screen.getByRole('button', { name: 'Minimize Alpha' }));
        expect(screen.queryByText('body text')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Minimize Alpha' }));
        expect(screen.getByText('body text')).toBeInTheDocument();
    });
});

describe('window geometry', () => {
    const r = { x: 100, y: 100, width: 300, height: 200 };

    it('resizes from any edge without going under the minimum', () => {
        expect(resizeRect(r, 'se', 50, 20, 100, 100)).toEqual({ x: 100, y: 100, width: 350, height: 220 });
        expect(resizeRect(r, 'nw', 50, 20, 100, 100)).toEqual({ x: 150, y: 120, width: 250, height: 180 });
        expect(resizeRect(r, 'w', 500, 0, 100, 100)).toEqual({ x: 300, y: 100, width: 100, height: 200 });
    });

    it('keeps a title bar in reach', () => {
        const bounds = { width: 800, height: 600 };
        expect(clampRect({ ...r, x: 2000, y: -50 }, bounds, 100, 100)).toEqual({ x: 736, y: 0, width: 300, height: 200 });
        expect(clampRect({ ...r, x: -1000, y: 5000 }, bounds, 100, 100)).toEqual({ x: -236, y: 568, width: 300, height: 200 });
    });

    it('fits an opening window wholly inside a smaller manager', () => {
        expect(fitRect({ x: 900, y: 450, width: 520, height: 200 }, { width: 400, height: 600 }, 240, 140)).toEqual({ x: 0, y: 400, width: 400, height: 200 });
        expect(fitRect(r, null, 240, 140)).toEqual(r);
    });
});

describe('Window defaultAnchor', () => {
    afterEach(() => vi.restoreAllMocks());

    it('counts x from the right with anchor end, and resolves shares of the manager', () => {
        const bounds = { width: 1000, height: 600 };
        expect(openingRect({ x: 16, y: 80, width: 320, height: 200 }, bounds, 'end')).toEqual({ x: 664, y: 80, width: 320, height: 200 });
        expect(openingRect({ width: '40%', height: '50%' }, bounds, 'start')).toEqual({ x: 24, y: 24, width: 400, height: 300 });
        expect(openingRect({ width: '40%' }, null, 'end')).toEqual({ x: 24, y: 24, width: 420, height: 300 });
    });

    it('opens against the right edge of the content, measured, not the page', () => {
        // The manager's layer measures 900 x 500 (jsdom has no layout).
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(900);
        vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(500);
        render(
            <WindowManager>
                <Window id="a" title="Alpha" defaultAnchor="end" defaultRect={{ x: 12, y: 60, width: '30%', height: 200 }}>a</Window>
            </WindowManager>,
        );
        expect(screen.getByRole('dialog', { name: 'Alpha' })).toHaveStyle({ left: '618px', top: '60px', width: '270px', height: '200px' });
    });
});
