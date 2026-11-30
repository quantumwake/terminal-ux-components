import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';
import { useThemeChoice } from '../theme/themeChoice';
import { ThemeSwitch } from './ThemeSwitch';

const root = () => document.documentElement;

// An in-memory localStorage per test: newer Node versions put their own
// (unconfigured) localStorage on the global, which shadows jsdom's.
function memoryStorage(): Storage {
    const data = new Map<string, string>();
    return {
        get length() {
            return data.size;
        },
        clear: () => data.clear(),
        getItem: (k: string) => data.get(k) ?? null,
        key: (i: number) => Array.from(data.keys())[i] ?? null,
        removeItem: (k: string) => void data.delete(k),
        setItem: (k: string, v: string) => void data.set(k, String(v)),
    };
}

const useStorage = (storage: Storage) => Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });

beforeEach(() => {
    useStorage(memoryStorage());
});

afterEach(() => {
    root().removeAttribute('data-theme');
    root().style.colorScheme = '';
    vi.restoreAllMocks();
});

describe('ThemeProvider choice', () => {
    it('without choice changes nothing outside its subtree', () => {
        const Probe = () => <span>{useTheme().bg}</span>;
        render(
            <ThemeProvider theme={{ bg: 'host-bg' }}>
                <Probe />
            </ThemeProvider>,
        );
        expect(screen.getByText('host-bg')).toBeInTheDocument();
        expect(root().hasAttribute('data-theme')).toBe(false);
        expect(document.querySelector('style[data-tux-themes]')).toBeNull();
    });

    it('with choice sets data-theme on <html>, Graphite by default, and writes the stylesheet', () => {
        render(<ThemeProvider choice>x</ThemeProvider>);
        expect(root().getAttribute('data-theme')).toBe('graphite');
        expect(root().style.colorScheme).toBe('dark');
        expect(document.querySelector('style[data-tux-themes]')?.textContent).toContain('[data-theme="linen"]');
    });

    it('opens in the saved theme, and ignores a saved value it does not know', () => {
        window.localStorage.setItem('app.theme', 'linen');
        const { unmount } = render(<ThemeProvider choice={{ storageKey: 'app.theme' }}>x</ThemeProvider>);
        expect(root().getAttribute('data-theme')).toBe('linen');
        expect(root().style.colorScheme).toBe('light');
        unmount();
        window.localStorage.setItem('app.theme', 'neon');
        render(<ThemeProvider choice={{ storageKey: 'app.theme', defaultThemeId: 'slate' }}>x</ThemeProvider>);
        expect(root().getAttribute('data-theme')).toBe('slate');
    });

    it('still themes the page when storage throws (a private window)', () => {
        const denied = () => {
            throw new Error('denied');
        };
        useStorage({ ...memoryStorage(), getItem: denied, setItem: denied });
        render(
            <ThemeProvider choice>
                <ThemeSwitch />
            </ThemeProvider>,
        );
        expect(root().getAttribute('data-theme')).toBe('graphite');
        fireEvent.click(screen.getByRole('button', { name: 'Appearance: Graphite' }));
        fireEvent.click(screen.getByRole('menuitemradio', { name: /Dusk/ }));
        expect(root().getAttribute('data-theme')).toBe('dusk');
    });

    it("leaves <html> alone with target 'none', and shares the choice through context", () => {
        const Probe = () => <span>{useThemeChoice()?.resolved.label}</span>;
        render(
            <ThemeProvider choice={{ target: 'none', defaultThemeId: 'tide', storageKey: null }}>
                <Probe />
            </ThemeProvider>,
        );
        expect(screen.getByText('Tide')).toBeInTheDocument();
        expect(root().hasAttribute('data-theme')).toBe(false);
    });
});

describe('ThemeSwitch', () => {
    it('lists every theme, ticks the current one, and applies and saves a choice', () => {
        const onChange = vi.fn();
        render(
            <ThemeProvider choice={{ storageKey: 'app.theme' }}>
                <ThemeSwitch onChange={onChange} />
            </ThemeProvider>,
        );
        const button = screen.getByRole('button', { name: 'Appearance: Graphite' });
        expect(button).toHaveAttribute('aria-expanded', 'false');
        fireEvent.click(button);
        const items = screen.getAllByRole('menuitemradio');
        expect(items).toHaveLength(10);
        expect(items[0]).toHaveAttribute('aria-checked', 'true');
        expect(document.activeElement).toBe(items[0]);
        fireEvent.click(screen.getByRole('menuitemradio', { name: /Paper/ }));
        expect(root().getAttribute('data-theme')).toBe('light');
        expect(window.localStorage.getItem('app.theme')).toBe('light');
        expect(onChange).toHaveBeenCalledWith('light');
        expect(screen.queryByRole('menu')).toBeNull();
        expect(screen.getByRole('button', { name: 'Appearance: Paper' })).toHaveFocus();
    });

    it('moves with the arrow keys and closes on Escape, back on the button', () => {
        render(
            <ThemeProvider choice={{ storageKey: null }}>
                <ThemeSwitch />
            </ThemeProvider>,
        );
        fireEvent.click(screen.getByRole('button', { name: /Appearance/ }));
        const items = screen.getAllByRole('menuitemradio');
        fireEvent.keyDown(document, { key: 'ArrowDown' });
        expect(document.activeElement).toBe(items[1]);
        fireEvent.keyDown(document, { key: 'End' });
        expect(document.activeElement).toBe(items[items.length - 1]);
        fireEvent.keyDown(document, { key: 'ArrowDown' });
        expect(document.activeElement).toBe(items[0]);
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(screen.queryByRole('menu')).toBeNull();
        expect(screen.getByRole('button', { name: /Appearance/ })).toHaveFocus();
    });

    it("offers 'system' when allowed", () => {
        render(
            <ThemeProvider choice={{ storageKey: null, allowSystem: true }}>
                <ThemeSwitch variant="label" />
            </ThemeProvider>,
        );
        fireEvent.click(screen.getByRole('button', { name: /Appearance/ }));
        fireEvent.click(screen.getByRole('menuitemradio', { name: /System/ }));
        expect(root().getAttribute('data-theme')).toBe('system');
        expect(screen.getByRole('button', { name: 'Appearance: System' })).toHaveTextContent('System');
    });

    it('works without a choice-enabled provider, from its own options', () => {
        render(<ThemeSwitch options={{ storageKey: 'solo.theme', defaultThemeId: 'bbs' }} />);
        expect(root().getAttribute('data-theme')).toBe('bbs');
        fireEvent.click(screen.getByRole('button', { name: 'Appearance: BBS' }));
        fireEvent.click(screen.getByRole('menuitemradio', { name: /Phosphor/ }));
        expect(window.localStorage.getItem('solo.theme')).toBe('phosphor');
        expect(root().getAttribute('data-theme')).toBe('phosphor');
    });
});

describe('ThemeSwitch menu placement', () => {
    const at = (rect: Partial<DOMRect>) =>
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, width: 80, height: 20, top: 0, bottom: 0, left: 0, right: 0, toJSON: () => ({}), ...rect } as DOMRect);

    it('draws the menu on <body>, fixed, so no ancestor that clips can cut it', () => {
        at({ top: 876, bottom: 896, left: 1300, right: 1380 });
        render(
            <ThemeProvider choice>
                <span style={{ overflow: 'hidden' }} data-testid="clip">
                    <ThemeSwitch variant="label" placement="above" />
                </span>
            </ThemeProvider>,
        );
        fireEvent.click(screen.getByRole('button', { name: /Appearance/ }));
        const menu = screen.getByRole('menu');
        expect(screen.getByTestId('clip').contains(menu)).toBe(false);
        expect(menu.parentElement).toBe(document.body);
        expect(menu.style.position).toBe('fixed');
    });

    it('opens on the side with room when the asked side has none', () => {
        Object.defineProperty(window, 'innerHeight', { value: 900, configurable: true });
        Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
        at({ top: 4, bottom: 24, left: 1300, right: 1380 });
        render(
            <ThemeProvider choice>
                <ThemeSwitch placement="above" />
            </ThemeProvider>,
        );
        fireEvent.click(screen.getByRole('button', { name: /Appearance/ }));
        const menu = screen.getByRole('menu');
        expect(menu.getAttribute('data-side')).toBe('below');
        expect(menu.style.top).toBe('30px');
    });
});
