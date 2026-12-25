import React, { useEffect, useId, useRef, useState } from 'react';
import { studio, radius } from '../theme/studio';
import { useAppShell } from './AppShell';
import { ShellIcon } from './shellIcons';
import { ShellStyles } from './shellStyles';

// OrganizationSwitcher is the organization chip and its menu. TopMenu draws
// it after the brand (its `organization` props); a page can also place it
// alone (a sign-in page that asks which organization to open).
//
// Keyboard as every menu here: it opens on the ticked item, Up, Down, Home
// and End move, Enter chooses, Escape and Tab close back on the chip.
//
// Additions in 0.24.0, all opt-in (without them the chip and menu are as
// before):
//   - `pending`: a switch is under way. The chip says "Switching…", has
//     aria-busy, and does not open, so a second switch cannot start.
//   - `filterAt`: from this many organizations, the menu starts with a find
//     field; Down goes from it to the list.

export interface TopMenuOrganization {
    id: string;
    label: string;
    /** A second line in the menu: the role, the plan. */
    hint?: string;
}

export interface OrganizationSwitcherProps {
    /** The organization in use: an id from `organizations`, or a name. */
    current: string;
    /** What the menu offers: names, or { id, label, hint }. Default: just the current one. */
    organizations?: Array<string | TopMenuOrganization>;
    /** Called with the id of another organization. */
    onChoose?: (id: string) => void;
    /** An action under the list ('New organization', 'Manage'). */
    action?: { label: string; onClick: () => void };
    /** A switch is under way. */
    pending?: boolean;
    /** Show a find field from this many organizations. Default: never. */
    filterAt?: number;
    /** The chip's height and edge: 'large' is the App v2 header's bordered chip. */
    size?: 'default' | 'large';
    /** A narrower chip. Default: the AppShell's narrow state. */
    narrow?: boolean;
    /** The word before the name in the chip's accessible name. Default 'Organization'. */
    label?: string;
}

const asOrganization = (o: string | TopMenuOrganization): TopMenuOrganization => (typeof o === 'string' ? { id: o, label: o } : o);

export const OrganizationSwitcher: React.FC<OrganizationSwitcherProps> = ({ current, organizations: choices, onChoose, action, pending = false, filterAt, size = 'default', narrow: narrowProp, label = 'Organization' }) => {
    const shell = useAppShell();
    const narrow = narrowProp ?? shell?.narrow ?? false;
    const large = size === 'large';
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const chip = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const find = useRef<HTMLInputElement>(null);
    const menuId = `tux-org-${useId().replace(/:/g, '')}`;
    const list = choices && choices.length > 0 ? choices.map(asOrganization) : [{ id: current, label: current }];
    const shown = list.find((o) => o.id === current) ?? { id: current, label: current };
    const filtering = filterAt !== undefined && list.length >= filterAt;
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const visible = filtering && words.length ? list.filter((o) => words.every((w) => `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(w))) : list;

    const close = (focusChip: boolean) => {
        setOpen(false);
        setQuery('');
        if (focusChip) chip.current?.focus();
    };

    // A switch that starts closes the menu. Focus in the menu goes back to
    // the chip, so it does not fall to the page body.
    useEffect(() => {
        if (!pending || !open) return;
        const active = document.activeElement;
        close(Boolean(active && (menu.current?.contains(active) || find.current === active)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pending]);

    useEffect(() => {
        if (!open) return;
        const items = () => Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"],[role="menuitem"]') ?? []);
        if (find.current) find.current.focus();
        else (items().find((el) => el.getAttribute('aria-checked') === 'true') ?? items()[0])?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape' || event.key === 'Tab') return close(true);
            const inFind = document.activeElement === find.current;
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
            if (inFind && (event.key === 'Home' || event.key === 'End')) return;
            event.preventDefault();
            const all = items();
            if (event.key === 'Home') return all[0]?.focus();
            if (event.key === 'End') return all[all.length - 1]?.focus();
            const at = all.indexOf(document.activeElement as HTMLElement);
            if (event.key === 'ArrowUp' && at === 0 && find.current) return find.current.focus();
            // From the find field (at -1): ArrowDown goes to the first, ArrowUp to the last.
            if (at < 0) return (event.key === 'ArrowDown' ? all[0] : all[all.length - 1])?.focus();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            all[(at + step + all.length) % all.length]?.focus();
        };
        const onPointer = (event: MouseEvent) => {
            const target = event.target as Node;
            if (menu.current?.contains(target) || find.current?.contains(target) || chip.current?.contains(target)) return;
            setOpen(false);
            setQuery('');
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('mousedown', onPointer);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('mousedown', onPointer);
        };
    }, [open]);

    const row: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '6px 8px', border: 0, borderRadius: radius(6), background: 'transparent', color: studio.text, font: 'inherit', fontSize: 13, textAlign: 'left', cursor: 'pointer' };
    const popup: React.CSSProperties = { position: 'absolute', top: 'calc(100% + 6px)', left: 0, zIndex: 40, display: 'flex', flexDirection: 'column', minWidth: 220, maxWidth: 300, maxHeight: 'min(60vh, 420px)', overflowY: 'auto', padding: 6, borderRadius: radius(8), background: studio.card, border: `1px solid ${studio.line}`, boxShadow: '0 8px 24px rgba(0,0,0,0.35)', fontFamily: studio.font, boxSizing: 'border-box' };

    const items = (
        <>
            {visible.map((o) => {
                const on = o.id === shown.id;
                return (
                    <button
                        key={o.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={on}
                        tabIndex={-1}
                        className="tux-item tux-focus"
                        onClick={() => {
                            close(true);
                            if (!on) onChoose?.(o.id);
                        }}
                        style={{ ...row, background: on ? studio.selected : 'transparent' }}
                    >
                        <span style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 }}>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.label}</span>
                            {o.hint ? <span style={{ fontSize: 11, color: studio.textFaint }}>{o.hint}</span> : null}
                        </span>
                        {on ? <ShellIcon name="check" size={14} /> : null}
                    </button>
                );
            })}
            {action ? (
                <>
                    <div aria-hidden="true" style={{ height: 1, margin: '6px 4px', background: studio.rule }} />
                    <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        className="tux-item tux-focus"
                        onClick={() => {
                            close(true);
                            action.onClick();
                        }}
                        style={{ ...row, color: studio.textMuted }}
                    >
                        {action.label}
                    </button>
                </>
            ) : null}
        </>
    );

    return (
        <span style={{ position: 'relative', display: 'inline-flex', flex: 'none' }}>
            <ShellStyles />
            <button
                ref={chip}
                type="button"
                className="tux-icon-btn tux-focus"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={pending ? `${label}: ${shown.label}, switching` : `${label}: ${shown.label}`}
                aria-busy={pending || undefined}
                aria-disabled={pending || undefined}
                onClick={() => {
                    if (pending) return;
                    if (open) close(false);
                    else setOpen(true);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: large ? 8 : 6, maxWidth: narrow ? 120 : 220, height: large ? 34 : 30, padding: large ? '0 12px' : '0 10px', border: large ? `1px solid ${studio.line}` : 0, borderRadius: radius(large ? 8 : 6), background: studio.track, color: studio.text, font: 'inherit', fontSize: 13, cursor: pending ? 'progress' : 'pointer', boxSizing: 'border-box' }}
            >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{shown.label}</span>
                {pending ? (
                    <span className="tux-pulse" style={{ flex: 'none', fontSize: 12, color: studio.textFaint, animation: 'tux-pulse 1.2s ease-in-out infinite' }}>
                        Switching…
                    </span>
                ) : (
                    <span style={{ display: 'inline-flex', color: studio.textFaint, flex: 'none' }}>
                        <ShellIcon name="chevronDown" size={12} />
                    </span>
                )}
            </button>
            {open && !filtering ? (
                <div ref={menu} role="menu" aria-label="Organizations" style={popup}>
                    {items}
                </div>
            ) : null}
            {open && filtering ? (
                <div style={popup}>
                    <input
                        ref={find}
                        type="search"
                        className="tux-focus"
                        aria-label="Find an organization"
                        aria-controls={menuId}
                        placeholder="Find an organization"
                        autoComplete="off"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        style={{ boxSizing: 'border-box', width: '100%', height: 30, marginBottom: 6, padding: '0 8px', border: `1px solid ${studio.line}`, borderRadius: radius(6), background: studio.ground, color: studio.text, font: 'inherit', fontSize: 13 }}
                    />
                    <div ref={menu} id={menuId} role="menu" aria-label="Organizations" style={{ display: 'flex', flexDirection: 'column' }}>
                        {items}
                    </div>
                    {visible.length === 0 ? (
                        <div role="status" style={{ padding: '6px 8px', color: studio.textFaint, fontSize: 13 }}>
                            No organization matches.
                        </div>
                    ) : null}
                </div>
            ) : null}
        </span>
    );
};

export default OrganizationSwitcher;
