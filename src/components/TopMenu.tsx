import React from 'react';
import { studio, radius } from '../theme/studio';
import { useAppShell } from './AppShell';
import { ShellIcon } from './shellIcons';
import { ShellStyles } from './shellStyles';

// TopMenu is the shell's top bar: a menu button (when the shell has a side
// menu), the brand, a lead slot (an organization chip, a switcher), the
// app's top-level sections, and a trailing slot (ThemeSwitch, the person).
//
// It is AppHeader's general form. AppHeader stays as the Studio board header
// it is pixel-checked against; TopMenu is for every other console, and has
// slots where hosts used to portal into AppHeader.
//
// The sections are links with aria-current, not tabs: each is a page. On a
// narrow shell the brand keeps only its mark and the sections scroll
// sideways rather than wrap, so the bar keeps one height.

export interface TopMenuItem {
    id: string;
    label: string;
    /** A 16px icon before the label. */
    icon?: React.ReactNode;
    /** Render as a link to this address; otherwise a button calling onNavigate. */
    href?: string;
    disabled?: boolean;
}

export interface TopMenuProps {
    /** The product: a mark (one or two letters, or an icon) and its name. */
    brand?: { mark?: React.ReactNode; name: React.ReactNode; href?: string };
    /** After the brand: an organization chip, a desktop switcher. */
    lead?: React.ReactNode;
    items?: TopMenuItem[];
    /** The id of the section on screen. */
    current?: string;
    onNavigate?: (id: string, event: React.MouseEvent) => void;
    /** The right end: a ThemeSwitch, the person, a primary action. */
    trailing?: React.ReactNode;
    /** Show the side-menu button. Default: when inside an AppShell with a side menu. */
    menuButton?: boolean;
    /** A shorter bar (44px instead of 52px) for dense consoles. */
    compact?: boolean;
    /** Accessible name of the section links. Default 'Sections'. */
    label?: string;
}

export const TopMenu: React.FC<TopMenuProps> = ({ brand, lead, items = [], current, onNavigate, trailing, menuButton, compact = false, label = 'Sections' }) => {
    const shell = useAppShell();
    const narrow = shell?.narrow ?? false;
    const showMenuButton = menuButton ?? Boolean(shell?.hasSide);
    const menuExpanded = narrow ? shell?.drawerOpen ?? false : !(shell?.sideCollapsed ?? false);

    return (
        <header
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: narrow ? 8 : 14,
                height: compact ? 44 : 52,
                padding: narrow ? '0 8px' : '0 12px',
                background: studio.header,
                color: studio.text,
                fontFamily: studio.font,
                boxSizing: 'border-box',
                minWidth: 0,
            }}
        >
            <ShellStyles />
            {showMenuButton ? (
                <button
                    type="button"
                    className="tux-icon-btn tux-focus"
                    aria-label={menuButtonLabel(narrow, menuExpanded)}
                    aria-expanded={menuExpanded}
                    aria-controls="tux-shell-side"
                    onClick={() => shell?.toggleSide()}
                    style={iconButton}
                >
                    <ShellIcon name="menu" size={18} />
                </button>
            ) : null}
            {brand ? <Brand brand={brand} narrow={narrow} /> : null}
            {lead ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 'none' }}>{lead}</div> : null}
            {items.length > 0 ? (
                <nav aria-label={label} className="tux-topnav" style={{ display: 'flex', gap: 2, minWidth: 0, flex: '0 1 auto', overflowX: 'auto' }}>
                    {items.map((item) => (
                        <NavLink key={item.id} item={item} current={item.id === current} onNavigate={onNavigate} />
                    ))}
                </nav>
            ) : null}
            <div style={{ flex: '1 1 0', minWidth: 0 }} />
            {trailing ? <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 'none' }}>{trailing}</div> : null}
        </header>
    );
};

// menuButtonLabel says what a press will do: open or close the drawer when
// narrow, collapse or expand the side menu when wide.
function menuButtonLabel(narrow: boolean, expanded: boolean): string {
    if (narrow) return expanded ? 'Close menu' : 'Open menu';
    return expanded ? 'Collapse menu' : 'Expand menu';
}

const iconButton: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    flex: 'none',
    border: 0,
    borderRadius: radius(6),
    background: 'transparent',
    color: studio.textFaint,
    cursor: 'pointer',
};

const Brand: React.FC<{ brand: NonNullable<TopMenuProps['brand']>; narrow: boolean }> = ({ brand, narrow }) => {
    const inner = (
        <>
            {brand.mark !== undefined ? (
                <span
                    aria-hidden={typeof brand.mark === 'string' ? true : undefined}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 26,
                        height: 26,
                        borderRadius: radius(6),
                        background: studio.accent,
                        color: studio.ink,
                        fontFamily: studio.mono,
                        fontWeight: 600,
                        fontSize: 13,
                        flex: 'none',
                    }}
                >
                    {brand.mark}
                </span>
            ) : null}
            {/* Narrow keeps the mark; the name stays for screen readers. */}
            <span style={narrow && brand.mark !== undefined ? visuallyHidden : { fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap' }}>{brand.name}</span>
        </>
    );
    const box: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 10, flex: 'none', color: studio.text, textDecoration: 'none' };
    if (!brand.href) return <span style={box}>{inner}</span>;
    return (
        <a href={brand.href} className="tux-focus" style={{ ...box, borderRadius: radius(6) }}>
            {inner}
        </a>
    );
};

const NavLink: React.FC<{ item: TopMenuItem; current: boolean; onNavigate?: TopMenuProps['onNavigate'] }> = ({ item, current, onNavigate }) => {
    const style: React.CSSProperties = {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 10px',
        border: 0,
        borderRadius: radius(6),
        background: current ? studio.selected : 'transparent',
        color: current ? studio.text : studio.textFaint,
        font: 'inherit',
        fontSize: 13,
        fontWeight: current ? 500 : 400,
        whiteSpace: 'nowrap',
        textDecoration: 'none',
        cursor: item.disabled ? 'default' : 'pointer',
        opacity: item.disabled ? 0.5 : 1,
        flex: 'none',
    };
    const content = (
        <>
            {item.icon ? <span style={{ display: 'inline-flex' }} aria-hidden="true">{item.icon}</span> : null}
            {item.label}
        </>
    );
    const onClick = (event: React.MouseEvent) => {
        if (item.disabled) {
            event.preventDefault();
            return;
        }
        onNavigate?.(item.id, event);
    };
    if (item.href && !item.disabled) {
        return (
            <a href={item.href} className="tux-item tux-focus" aria-current={current ? 'page' : undefined} onClick={onClick} style={style}>
                {content}
            </a>
        );
    }
    return (
        <button type="button" className="tux-item tux-focus" aria-current={current ? 'page' : undefined} disabled={item.disabled} onClick={onClick} style={style}>
            {content}
        </button>
    );
};

const visuallyHidden: React.CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' };

export default TopMenu;
