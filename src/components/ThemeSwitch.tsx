import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { studio, radius } from '../theme/studio';
import { useThemeChoice, useThemeChoiceState } from '../theme/themeChoice';
import type { ThemeChoiceOptions } from '../theme/themeChoice';
import { DEFAULT_LIGHT_THEME_ID, DEFAULT_THEME_ID, SYSTEM_THEME_ID, findTheme } from '../theme/themes';
import { ShellIcon } from './shellIcons';
import { ShellStyles } from './shellStyles';
import { placeMenu } from './menuPlacement';
import type { MenuPlace } from './menuPlacement';

// ThemeSwitch is the Appearance menu: a button showing the current theme's
// swatch (and its name, as `variant="label"`), and a menu of every theme
// with its swatch and hint. A choice applies at once and is saved.
//
// It reads and sets the ThemeProvider's choice (<ThemeProvider choice>).
// Without one it keeps its own, from `options`, so it still works alone.
// onChange is where a host saves the choice to the account as well.
//
// Keyboard: the button opens the menu on the ticked theme; Up/Down move,
// Enter or Space choose, Escape and Tab close it and return to the button.
//
// The menu is drawn in a portal on <body>, `fixed`, at a place worked out
// from the button (menuPlacement.ts): on the side `placement` asks for when
// it fits, else flipped to the side with more room, capped to that room and
// scrolling inside; slid sideways to stay inside the viewport. So a switch
// at the bottom of the screen, or inside a status bar segment that clips
// its content, still opens a whole, visible menu.

export interface ThemeSwitchProps {
    /** 'swatch' (the chip alone, for a top bar) or 'label' (chip and name, for a status bar). Default 'swatch'. */
    variant?: 'swatch' | 'label';
    /** Open the menu below the button or above it (in a status bar). It flips when only the other side has room. Default 'below'. */
    placement?: 'below' | 'above';
    /** Align the menu with the button's start or end edge. Default 'end'. */
    align?: 'start' | 'end';
    /** Called with each choice, after it is applied and saved locally. */
    onChange?: (id: string) => void;
    /** Under the list: a note, a link to more settings. */
    menuFooter?: React.ReactNode;
    /** The menu's name. Default 'Appearance'. */
    label?: string;
    /** Used only without a choice-enabled ThemeProvider. */
    options?: ThemeChoiceOptions;
}

// Swatch is a theme's ground with its accent as a dot.
const Swatch: React.FC<{ swatch: [string, string]; on?: boolean; size?: number; split?: [string, string] }> = ({ swatch, on = false, size = 14, split }) => (
    <span
        aria-hidden="true"
        style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            width: Math.round(size * 1.4),
            height: size,
            borderRadius: radius(4),
            // 'System' is drawn as its two grounds, half and half.
            background: split ? `linear-gradient(90deg, ${split[0]} 50%, ${split[1]} 50%)` : swatch[0],
            boxShadow: `inset 0 0 0 1px ${on ? studio.accent : studio.textFaint}`,
        }}
    >
        <span style={{ width: Math.round(size / 2.5), height: Math.round(size / 2.5), borderRadius: radius('50%'), background: swatch[1] }} />
    </span>
);

// MENU_WIDTH and MENU_MAX_HEIGHT: the menu at its largest; a small window
// gets less (placeMenu).
const MENU_WIDTH = 248;
const MENU_MAX_HEIGHT = 460;

// useIsoLayoutEffect: a layout effect in the browser, a plain one on a server.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface MenuEntry {
    id: string;
    label: string;
    hint: string;
    swatch: [string, string];
    split?: [string, string];
}

export const ThemeSwitch: React.FC<ThemeSwitchProps> = ({ variant = 'swatch', placement = 'below', align = 'end', onChange, menuFooter, label = 'Appearance', options }) => {
    const shared = useThemeChoice();
    // Always called (hooks may not be conditional); inert when the provider holds the choice.
    const own = useThemeChoiceState(shared ? { storageKey: null, target: 'none', themes: options?.themes } : options);
    const choice = shared ?? own;
    const [open, setOpen] = useState(false);
    const button = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const [place, setPlace] = useState<MenuPlace | null>(null);

    const entries: MenuEntry[] = choice.themes.map((t) => ({ id: t.id, label: t.label, hint: t.hint, swatch: t.swatch }));
    if (choice.allowSystem) {
        const dark = findTheme(DEFAULT_THEME_ID, choice.themes) ?? choice.themes[0];
        const light = findTheme(DEFAULT_LIGHT_THEME_ID, choice.themes) ?? dark;
        entries.unshift({ id: SYSTEM_THEME_ID, label: 'System', hint: `Follows the device: ${dark.label} or ${light.label}`, swatch: [dark.swatch[0], dark.swatch[1]], split: [dark.swatch[0], light.swatch[0]] });
    }
    const shown = entries.find((e) => e.id === choice.themeId) ?? entries[0];

    const close = (focusButton: boolean) => {
        setOpen(false);
        if (focusButton) button.current?.focus();
    };

    // reposition: measure the button and the menu's natural height, and
    // place the menu where it fits. Run on opening, and on any resize or
    // scroll while open (the button moves with the page).
    const reposition = useCallback(() => {
        const anchor = button.current?.getBoundingClientRect();
        if (!anchor) return;
        const natural = menu.current ? menu.current.scrollHeight : MENU_MAX_HEIGHT;
        setPlace(
            placeMenu(anchor, {
                placement,
                align,
                width: MENU_WIDTH,
                maxHeight: Math.min(MENU_MAX_HEIGHT, natural || MENU_MAX_HEIGHT),
                viewport: { width: window.innerWidth, height: window.innerHeight },
            }),
        );
    }, [placement, align]);

    useIsoLayoutEffect(() => {
        if (!open) {
            setPlace(null);
            return;
        }
        reposition();
        window.addEventListener('resize', reposition);
        window.addEventListener('scroll', reposition, true);
        return () => {
            window.removeEventListener('resize', reposition);
            window.removeEventListener('scroll', reposition, true);
        };
    }, [open, reposition]);

    useEffect(() => {
        if (!open) return;
        const items = () => Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? []);
        const first = items().find((el) => el.getAttribute('aria-checked') === 'true') ?? items()[0];
        first?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape' || event.key === 'Tab') return close(true);
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;
            event.preventDefault();
            const list = items();
            if (event.key === 'Home') return list[0]?.focus();
            if (event.key === 'End') return list[list.length - 1]?.focus();
            const at = list.indexOf(document.activeElement as HTMLElement);
            const step = event.key === 'ArrowDown' ? 1 : -1;
            list[(at + step + list.length) % list.length]?.focus();
        };
        const onPointer = (event: MouseEvent) => {
            const target = event.target as Node;
            if (menu.current?.contains(target) || button.current?.contains(target)) return;
            setOpen(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('mousedown', onPointer);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('mousedown', onPointer);
        };
    }, [open]);

    const choose = (id: string) => {
        choice.setThemeId(id);
        onChange?.(id);
        close(true);
    };

    // Until it is measured (the first layout pass) the menu is drawn
    // hidden, so it never flashes in the wrong place.
    const menuPlace: React.CSSProperties = place
        ? { top: place.top, bottom: place.bottom, left: place.left, width: place.width, maxHeight: place.maxHeight }
        : { top: 0, left: 0, width: MENU_WIDTH, maxHeight: MENU_MAX_HEIGHT, visibility: 'hidden' };

    return (
        <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <ShellStyles />
            <button
                ref={button}
                type="button"
                className="tux-icon-btn tux-focus"
                aria-label={`${label}: ${shown.label}`}
                title={`${label}: ${shown.label}`}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: variant === 'label' ? '2px 6px' : 4,
                    border: 0,
                    borderRadius: radius(6),
                    background: 'transparent',
                    color: studio.textMuted,
                    font: 'inherit',
                    fontFamily: studio.font,
                    fontSize: 12,
                    cursor: 'pointer',
                }}
            >
                <Swatch swatch={shown.swatch} split={shown.split} on={open} size={variant === 'label' ? 11 : 14} />
                {variant === 'label' ? <span>{shown.label}</span> : null}
            </button>
            {open && typeof document !== 'undefined' ? createPortal(
                <div
                    ref={menu}
                    role="menu"
                    aria-label={label}
                    data-side={place?.side}
                    className="tux-scroll"
                    style={{
                        position: 'fixed',
                        ...menuPlace,
                        // Above the shell's windows and a dialog's backdrop.
                        zIndex: 1000,
                        display: 'flex',
                        flexDirection: 'column',
                        overflowY: 'auto',
                        padding: 6,
                        borderRadius: radius(8),
                        background: studio.card,
                        border: `1px solid ${studio.line}`,
                        boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                        fontFamily: studio.font,
                        boxSizing: 'border-box',
                    }}
                >
                    <span style={{ padding: '4px 8px 6px', fontSize: 11, color: studio.textFaint }}>{label}</span>
                    {entries.map((t) => {
                        const on = t.id === shown.id;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                role="menuitemradio"
                                aria-checked={on}
                                tabIndex={-1}
                                className="tux-item tux-focus"
                                data-theme-id={t.id}
                                onClick={() => choose(t.id)}
                                style={{
                                    display: 'flex',
                                    flexShrink: 0,
                                    alignItems: 'center',
                                    gap: 10,
                                    width: '100%',
                                    padding: '6px 8px',
                                    border: 0,
                                    borderRadius: radius(6),
                                    background: on ? studio.selected : 'transparent',
                                    color: studio.text,
                                    font: 'inherit',
                                    fontSize: 13,
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                }}
                            >
                                <Swatch swatch={t.swatch} split={t.split} on={on} />
                                <span style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 }}>
                                    <span>{t.label}</span>
                                    <span style={{ fontSize: 11, color: studio.textFaint }}>{t.hint}</span>
                                </span>
                                {on ? <ShellIcon name="check" size={14} /> : null}
                            </button>
                        );
                    })}
                    {menuFooter ? <div style={{ padding: '6px 8px 2px', fontSize: 12, color: studio.textFaint }}>{menuFooter}</div> : null}
                </div>,
                document.body,
            ) : null}
        </span>
    );
};

export default ThemeSwitch;
