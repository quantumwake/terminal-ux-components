import React, { useRef, useState } from 'react';
import { studio, radius } from '../theme/studio';
import { useAppShell } from './AppShell';
import { ShellIcon } from './shellIcons';
import { ShellStyles } from './shellStyles';

// SideMenu is the shell's left navigation: groups of items, each with an
// icon, an active state, and an optional badge. Collapsed, it is a rail of
// icons with the label as the tooltip and the accessible name.
//
// It is the navigation, not the container: TerminalSidebar remains the
// resizable aside for a tool's own panes (and a SideMenu can sit inside
// one). Inside an AppShell it follows the shell's collapsed state and closes
// the drawer on a choice; outside one, pass `collapsed` yourself.
//
// Keyboard: the items are one list for the arrow keys (Up/Down, Home/End),
// and each is still a Tab stop, so it works however the user arrives.

export interface SideMenuItem {
    id: string;
    label: string;
    /** A 16px icon. Collapsed, an item without one shows its first letter. */
    icon?: React.ReactNode;
    /** Render as a link; otherwise a button calling onSelect. */
    href?: string;
    /** A count or a word at the right end (a dot when collapsed). */
    badge?: React.ReactNode;
    /**
     * A second line under the label (App v2's organization nav: "4 people ·
     * 1 waiting to join"). Hidden when collapsed; the item grows to two lines.
     */
    description?: React.ReactNode;
    disabled?: boolean;
}

export interface SideMenuGroup {
    id: string;
    /** A small heading over the group; omit for an unlabelled first group. */
    label?: string;
    items: SideMenuItem[];
    /** The heading folds the group. Default false. */
    collapsible?: boolean;
    defaultCollapsed?: boolean;
}

export interface SideMenuProps {
    groups: SideMenuGroup[];
    /** The id of the item on screen. */
    current?: string;
    onSelect?: (id: string, item: SideMenuItem, event: React.MouseEvent) => void;
    /** Icons only. Default: the enclosing AppShell's state, else false. */
    collapsed?: boolean;
    /** Above the groups: a search field, a project picker. */
    header?: React.ReactNode;
    /** Below the groups, above the collapse toggle. */
    footer?: React.ReactNode;
    /** Show the collapse toggle at the bottom. Default: inside a wide AppShell. */
    collapseToggle?: boolean;
    /** Accessible name of the navigation. Default 'Main'. */
    label?: string;
}

export const SideMenu: React.FC<SideMenuProps> = ({ groups, current, onSelect, collapsed, header, footer, collapseToggle, label = 'Main' }) => {
    const shell = useAppShell();
    const iconsOnly = collapsed ?? shell?.sideCollapsed ?? false;
    const showToggle = collapseToggle ?? Boolean(shell && !shell.narrow);
    const list = useRef<HTMLDivElement>(null);
    const [folded, setFolded] = useState<Record<string, boolean>>(() =>
        Object.fromEntries(groups.map((g) => [g.id, Boolean(g.collapsible && g.defaultCollapsed)])),
    );

    // Arrow keys move between items; disabled ones are skipped by the selector.
    const onKeyDown = (event: React.KeyboardEvent) => {
        const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
        if (!keys.includes(event.key)) return;
        const items = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-menu-item]:not([disabled])') ?? []);
        if (items.length === 0) return;
        event.preventDefault();
        const at = items.indexOf(document.activeElement as HTMLElement);
        if (event.key === 'Home') return items[0].focus();
        if (event.key === 'End') return items[items.length - 1].focus();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        items[(at + step + items.length) % items.length].focus();
    };

    const choose = (item: SideMenuItem, event: React.MouseEvent) => {
        if (item.disabled) {
            event.preventDefault();
            return;
        }
        onSelect?.(item.id, item, event);
        if (shell?.narrow) shell.setDrawerOpen(false);
    };

    return (
        <nav
            aria-label={label}
            style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, width: '100%', background: studio.panel, fontFamily: studio.font, color: studio.text }}
        >
            <ShellStyles />
            {header && !iconsOnly ? <div style={{ padding: '12px 12px 4px', flex: 'none' }}>{header}</div> : null}
            <div ref={list} onKeyDown={onKeyDown} className="tux-scroll" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: 8 }}>
                {groups.map((group, index) => {
                    const isFolded = Boolean(folded[group.id]) && !iconsOnly;
                    const groupId = `tux-side-${group.id}`;
                    return (
                        <div key={group.id} role="group" aria-labelledby={group.label && !iconsOnly ? `${groupId}-label` : undefined} aria-label={group.label && iconsOnly ? group.label : undefined} style={{ marginTop: index === 0 ? 0 : 14 }}>
                            {iconsOnly && index > 0 ? <div aria-hidden="true" style={{ height: 1, margin: '0 8px 10px', background: studio.rule }} /> : null}
                            {group.label && !iconsOnly ? (
                                <GroupHeading
                                    id={`${groupId}-label`}
                                    label={group.label}
                                    collapsible={Boolean(group.collapsible)}
                                    folded={isFolded}
                                    controls={`${groupId}-items`}
                                    onToggle={() => setFolded((f) => ({ ...f, [group.id]: !f[group.id] }))}
                                />
                            ) : null}
                            <div id={`${groupId}-items`} hidden={isFolded} style={{ display: isFolded ? 'none' : 'flex', flexDirection: 'column', gap: 2 }}>
                                {group.items.map((item) => (
                                    <MenuItem key={item.id} item={item} active={item.id === current} iconsOnly={iconsOnly} onChoose={choose} />
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
            {footer ? <div style={{ padding: iconsOnly ? 8 : 12, flex: 'none' }}>{footer}</div> : null}
            {showToggle ? (
                <div style={{ padding: 8, flex: 'none', display: 'flex', justifyContent: iconsOnly ? 'center' : 'flex-end' }}>
                    <button
                        type="button"
                        className="tux-icon-btn tux-focus"
                        aria-label={iconsOnly ? 'Expand menu' : 'Collapse menu'}
                        title={iconsOnly ? 'Expand menu' : 'Collapse menu'}
                        onClick={() => shell?.setSideCollapsed(!iconsOnly)}
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 28, border: 0, borderRadius: radius(6), background: 'transparent', color: studio.textQuiet, cursor: 'pointer' }}
                    >
                        <ShellIcon name={iconsOnly ? 'chevronRight' : 'chevronLeft'} />
                    </button>
                </div>
            ) : null}
        </nav>
    );
};

const GroupHeading: React.FC<{ id: string; label: string; collapsible: boolean; folded: boolean; controls: string; onToggle: () => void }> = ({ id, label, collapsible, folded, controls, onToggle }) => {
    const text: React.CSSProperties = { fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: studio.textQuiet };
    if (!collapsible) {
        return (
            <div id={id} style={{ ...text, padding: '4px 10px 6px' }}>
                {label}
            </div>
        );
    }
    return (
        <button
            type="button"
            id={id}
            className="tux-focus"
            aria-expanded={!folded}
            aria-controls={controls}
            onClick={onToggle}
            style={{ ...text, display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '4px 10px 6px', border: 0, background: 'transparent', cursor: 'pointer', borderRadius: radius(4), font: 'inherit', fontFamily: studio.font }}
        >
            <span style={text}>{label}</span>
            <span style={{ display: 'inline-flex', transform: folded ? 'rotate(-90deg)' : undefined, transition: 'transform 120ms' }}>
                <ShellIcon name="chevronDown" size={12} />
            </span>
        </button>
    );
};

const ellipsis: React.CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

const MenuItem: React.FC<{ item: SideMenuItem; active: boolean; iconsOnly: boolean; onChoose: (item: SideMenuItem, event: React.MouseEvent) => void }> = ({ item, active, iconsOnly, onChoose }) => {
    const described = !iconsOnly && item.description !== undefined && item.description !== null && item.description !== '';
    const style: React.CSSProperties = {
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        boxSizing: 'border-box',
        minHeight: described ? 48 : 32,
        padding: iconsOnly ? '0' : described ? '7px 10px' : '0 10px',
        justifyContent: iconsOnly ? 'center' : 'flex-start',
        border: 0,
        borderRadius: radius(6),
        // The active item is the one place the accent marks the menu: a 2px
        // bar on its leading edge, over the selected surface.
        background: active ? studio.selected : 'transparent',
        boxShadow: active ? `inset 2px 0 0 ${studio.accent}` : undefined,
        color: active ? studio.text : studio.textMuted,
        font: 'inherit',
        fontSize: 13,
        fontWeight: active || described ? 500 : 400,
        textAlign: 'left',
        textDecoration: 'none',
        cursor: item.disabled ? 'default' : 'pointer',
        opacity: item.disabled ? 0.5 : 1,
    };
    const icon = item.icon ?? (iconsOnly ? <span style={{ fontSize: 12, fontWeight: 600, fontFamily: studio.mono }}>{item.label.slice(0, 1).toUpperCase()}</span> : null);
    const content = (
        <>
            {icon ? (
                <span aria-hidden="true" style={{ display: 'inline-flex', width: 16, justifyContent: 'center', flex: 'none', color: active ? studio.accent : 'inherit' }}>
                    {icon}
                </span>
            ) : null}
            {iconsOnly ? null : described ? (
                <span style={{ display: 'flex', flexDirection: 'column', gap: 1, flex: '1 1 auto', minWidth: 0 }}>
                    <span style={ellipsis}>{item.label}</span>
                    <span style={{ ...ellipsis, fontSize: 12, fontWeight: 400, color: active ? studio.textMuted : studio.textFaint }}>{item.description}</span>
                </span>
            ) : <span style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>}
            {item.badge !== undefined && item.badge !== null ? <Badge collapsed={iconsOnly}>{item.badge}</Badge> : null}
        </>
    );
    // Collapsed, the badge is a dot; its text joins the accessible name.
    const badgeText = typeof item.badge === 'string' || typeof item.badge === 'number' ? ` (${item.badge})` : '';
    const common = {
        'data-menu-item': '',
        className: 'tux-item tux-focus',
        'aria-current': active ? ('page' as const) : undefined,
        'aria-label': iconsOnly ? `${item.label}${badgeText}` : undefined,
        title: iconsOnly ? item.label : undefined,
        onClick: (event: React.MouseEvent) => onChoose(item, event),
        style,
    };
    if (item.href && !item.disabled) {
        return (
            <a href={item.href} {...common}>
                {content}
            </a>
        );
    }
    return (
        <button type="button" disabled={item.disabled} {...common}>
            {content}
        </button>
    );
};

const Badge: React.FC<{ collapsed: boolean; children: React.ReactNode }> = ({ collapsed, children }) => {
    if (collapsed) {
        return <span aria-hidden="true" style={{ position: 'absolute', top: 6, right: 8, width: 6, height: 6, borderRadius: radius('50%'), background: studio.accent }} />;
    }
    return (
        <span style={{ flex: 'none', minWidth: 18, padding: '1px 6px', borderRadius: radius(9), background: studio.track, color: studio.textFaint, fontSize: 11, fontFamily: studio.mono, textAlign: 'center', boxSizing: 'border-box' }}>{children}</span>
    );
};

export default SideMenu;
